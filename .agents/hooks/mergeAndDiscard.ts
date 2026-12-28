import path from 'node:path';

import { dataFolderAction, patchDataFolderAction } from './dataFolders.ts';
import { databaseScriptAction, hostedSupabaseAction, supabaseArgs } from './hostedProject.ts';
import {
  curlAccessAction,
  endpointPath,
  ghApiAccessAction,
  graphqlAccessAction,
} from './repositoryAccess.ts';
import { type SimpleCommand, simpleCommands } from './shellCommands.ts';

// The core of the block-merge-and-discard hook (docs/guides/hooks-guide.md):
// which simple command of a Bash command line merges a pull request, discards
// uncommitted work, changes who can access the repository, reaches a hosted
// Supabase project or uses a Supabase data folder agents may not, and the
// PreToolUse answer that denies it. Of a Codex patch it checks the data folders
// alone. blockMergeAndDiscard.ts feeds it the hook input and a Host backed by
// the file system.

/** What the hook asks the file system. Both take an absolute path. */
export type Host = {
  exists(file: string): boolean;
  readFile(file: string): string;
};

const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash']);
const KEYWORDS = new Set(['!', '{', 'if', 'then', 'else', 'elif', 'do', 'while', 'until']);
const WRAPPERS = new Set(['command', 'env', 'exec', 'nohup', 'sudo', 'time']);
// The wrapper options above that take the next word as their value.
const WRAPPER_VALUED = new Set(['-u', '-g', '-C', '-a']);
// `A=1`, `A+=1` and `A[0]=1`: Bash runs the command after each of them.
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*(\[[^\]]*\])?\+?=/;

// git's global options that take the next word as their value.
const GIT_VALUED = new Set([
  '-C',
  '-c',
  '--git-dir',
  '--work-tree',
  '--namespace',
  '--config-env',
  '--super-prefix',
  '--attr-source',
]);
// gh api's options that take the next word as their value.
const GH_API_VALUED = new Set([
  '-X',
  '--method',
  '-f',
  '--raw-field',
  '-F',
  '--field',
  '-H',
  '--header',
  '--input',
  '-q',
  '--jq',
  '-t',
  '--template',
  '--hostname',
  '--cache',
  '-p',
  '--preview',
]);

const MERGE_ENDPOINT = /(^|\/)pulls\/[^/?#]+\/merge(?=$|[/?#])/;
// Whether a gh api endpoint can reach the GraphQL endpoint, by the rule in
// docs/guides/hooks-guide.md (What it denies, item 2): GitHub documents none
// for its spellings, so the hook reads every spelling it lists as GraphQL.
const isGraphqlEndpoint = (endpoint: string) =>
  endpointPath(endpoint).split('/').pop() === 'graphql';
const MERGE_MUTATION =
  /\b(mergePullRequest|enablePullRequestAutoMerge|enqueuePullRequest)\b/;
// The verbs and endpoint words of the commands the hook denies, for a command
// it can't read.
const VERBS =
  /merge|enqueuePullRequest|graphql|collaborators|rulesets|\/protection|\b(auth|reset|clean|restore|stash|checkout|switch|worktree|rm|supabase)\b/i;

/** A rule of the hook: what its denied commands do. */
type Rule =
  | 'merge-or-discard'
  | 'repository-access'
  | 'hosted-project'
  | 'data-folder';
type Blocked = { action: string; rule: Rule };

const blockedBy = (rule: Rule, action: string | undefined): Blocked | undefined =>
  action ? { action, rule } : undefined;

/** The words of a command from its name on, past assignments and wrappers. */
function commandWords(words: string[]): string[] {
  let i = 0;
  while (i < words.length) {
    const word = words[i];
    i++;
    if (KEYWORDS.has(word) || ASSIGNMENT.test(word)) continue;
    const name = path.posix.basename(word);
    if (!WRAPPERS.has(name)) return [name, ...words.slice(i)];
    while (
      i < words.length &&
      (words[i].startsWith('-') || ASSIGNMENT.test(words[i]))
    ) {
      if (WRAPPER_VALUED.has(words[i])) i++;
      i++;
    }
  }
  return [];
}

/**
 * The scripts a shell runs from its arguments: the one `-c` names, or, with
 * no `-c` and no script file, its stdin. A script file is not read.
 */
function shellScripts(args: string[], stdin: string[]): string[] {
  let command = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') {
      const rest = args.slice(i + 1);
      if (command) return rest.slice(0, 1);
      return rest.length > 0 ? [] : stdin;
    }
    if (['-o', '+o', '-O', '+O', '--rcfile', '--init-file'].includes(arg)) {
      i++;
    } else if (arg.startsWith('--')) {
      continue;
    } else if (/^[-+]./.test(arg)) {
      if (arg.startsWith('-') && arg.includes('c')) command = true;
    } else {
      return command ? [arg] : [];
    }
  }
  return command ? [] : stdin;
}

// Whether a long option is `long`, written whole or abbreviated, as git
// accepts while the abbreviation is unambiguous. An ambiguous abbreviation
// matches too: git refuses it, so the answer changes nothing.
const isLong = (arg: string, long: string) => {
  const name = arg.split('=')[0];
  return name.length >= 3 && long.startsWith(name);
};

type Options = {
  longs: string[];
  shorts: string;
  operands: string[];
  afterDashDash: string[];
};

/**
 * A git subcommand's arguments split into options and operands. `valuedShort`
 * and `valuedLong` name the options whose value can be the next word.
 */
function options(
  args: string[],
  valuedShort = '',
  valuedLong: string[] = [],
): Options {
  const parsed: Options = { longs: [], shorts: '', operands: [], afterDashDash: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') {
      parsed.afterDashDash = args.slice(i + 1);
      break;
    }
    if (arg.startsWith('--')) {
      parsed.longs.push(arg);
      if (!arg.includes('=') && valuedLong.some((long) => isLong(arg, long))) i++;
    } else if (arg.startsWith('-') && arg.length > 1) {
      for (let j = 1; j < arg.length; j++) {
        parsed.shorts += arg[j];
        if (valuedShort.includes(arg[j])) {
          if (j === arg.length - 1) i++;
          break;
        }
      }
    } else {
      parsed.operands.push(arg);
    }
  }
  return parsed;
}

const has = (parsed: Options, short: string, long: string) =>
  parsed.shorts.includes(short) || parsed.longs.some((arg) => isLong(arg, long));

function checkCheckout(args: string[], dir: string, host: Host) {
  const parsed = options(args, 'bB', ['--orphan', '--conflict']);
  if (has(parsed, 'f', '--force')) return '`git checkout --force`';
  if (has(parsed, 'p', '--patch')) return '`git checkout --patch`';
  if (parsed.longs.some((arg) => isLong(arg, '--pathspec-from-file'))) {
    return '`git checkout --pathspec-from-file`';
  }
  if (parsed.afterDashDash.length > 0) return '`git checkout -- <path>`';
  // A git ref can't hold `*`, `?` or `[`, so an operand with one is a path.
  const pathOperand = parsed.operands.find(
    (operand) =>
      operand === '.' ||
      /[*?[]/.test(operand) ||
      host.exists(path.resolve(dir, operand)),
  );
  return pathOperand === undefined
    ? undefined
    : `\`git checkout\` on the path \`${pathOperand}\``;
}

function checkGit(args: string[], cwd: string, host: Host) {
  let dir = cwd;
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] === '-C') dir = path.resolve(dir, args[i + 1] ?? '');
    if (GIT_VALUED.has(args[i])) i++;
    i++;
  }
  const [subcommand, ...rest] = args.slice(i);
  switch (subcommand) {
    case 'reset': {
      const parsed = options(rest);
      const long = ['--hard', '--merge', '--keep'].find((option) =>
        parsed.longs.some((arg) => isLong(arg, option)),
      );
      return long && `\`git reset ${long}\``;
    }
    case 'clean':
      return has(options(rest, 'e', ['--exclude']), 'n', '--dry-run')
        ? undefined
        : '`git clean` without `--dry-run`';
    case 'restore': {
      const parsed = options(rest, 's', ['--source']);
      return has(parsed, 'S', '--staged') && !has(parsed, 'W', '--worktree')
        ? undefined
        : '`git restore` on the working tree';
    }
    case 'stash':
      return rest[0] === 'drop' || rest[0] === 'clear'
        ? `\`git stash ${rest[0]}\``
        : undefined;
    case 'checkout':
      return checkCheckout(rest, dir, host);
    case 'switch': {
      const parsed = options(rest, 'cC', ['--create', '--force-create', '--orphan']);
      if (has(parsed, 'f', '--force')) return '`git switch --force`';
      return parsed.longs.some((arg) => isLong(arg, '--discard-changes'))
        ? '`git switch --discard-changes`'
        : undefined;
    }
    case 'worktree':
      return rest[0] === 'remove' && has(options(rest.slice(1)), 'f', '--force')
        ? '`git worktree remove --force`'
        : undefined;
    case 'rm':
      return has(options(rest), 'f', '--force') ? '`git rm --force`' : undefined;
    default:
      return undefined;
  }
}

// Reads a `-F key=@file` field or an `--input` file of `gh api graphql`; `-` is
// stdin, which the hook can't read, so it throws, as a missing file does.
function readArgFile(file: string, dir: string, host: Host) {
  if (file === '-') throw new Error('the query comes from stdin');
  return host.readFile(path.resolve(dir, file));
}

function checkGhApi(args: string[], dir: string, host: Host): Blocked | undefined {
  let endpoint: string | undefined;
  let method: string | undefined;
  const texts: string[] = [];
  const files: string[] = [];
  for (let i = 0; i < args.length; i++) {
    // `-i`, the one short option without a value, can stand before another in
    // the same word, as in `-iXPUT`.
    const arg = args[i].replace(/^-i+(?=[A-Za-z])/, '-');
    let flag = arg;
    let value: string | undefined;
    if (arg.startsWith('--') && arg.includes('=')) {
      flag = arg.slice(0, arg.indexOf('='));
      value = arg.slice(arg.indexOf('=') + 1);
    } else if (/^-[A-Za-z]./.test(arg)) {
      flag = arg.slice(0, 2);
      value = arg.slice(2).replace(/^=/, '');
    }
    if (!GH_API_VALUED.has(flag)) {
      if (!arg.startsWith('-') && endpoint === undefined) endpoint = arg;
      continue;
    }
    value ??= args[++i] ?? '';
    if (flag === '-X' || flag === '--method') {
      method = value;
    } else if (flag === '--input') {
      files.push(value);
    } else if (['-f', '--raw-field', '-F', '--field'].includes(flag)) {
      const fieldValue = value.slice(value.indexOf('=') + 1);
      const typed = flag === '-F' || flag === '--field';
      if (typed && fieldValue.startsWith('@')) files.push(fieldValue.slice(1));
      else texts.push(fieldValue);
    }
  }
  if (endpoint === undefined) return undefined;
  if (MERGE_ENDPOINT.test(endpoint)) {
    return blockedBy(
      'merge-or-discard',
      '`gh api` on the pull request merge endpoint',
    );
  }
  // gh sends a POST once a call has a field or an input file.
  method ??= texts.length + files.length > 0 ? 'POST' : 'GET';
  const write = ghApiAccessAction(endpoint, method);
  if (write) return blockedBy('repository-access', write);
  if (!isGraphqlEndpoint(endpoint)) return undefined;
  // Only a GraphQL query can hold a mutation, so only it reads the files.
  texts.push(...files.map((file) => readArgFile(file, dir, host)));
  if (texts.some((text) => MERGE_MUTATION.test(text))) {
    return blockedBy('merge-or-discard', '`gh api graphql` with a merge mutation');
  }
  return blockedBy('repository-access', graphqlAccessAction(texts.join('\n')));
}

function checkGh(args: string[], dir: string, host: Host): Blocked | undefined {
  const operands: number[] = [];
  for (let i = 0; i < args.length && operands.length < 2; i++) {
    if (args[i] === '-R' || args[i] === '--repo') i++;
    else if (!args[i].startsWith('-')) operands.push(i);
  }
  const [first, second] = operands.map((i) => args[i]);
  if (first === 'pr' && second === 'merge') {
    return blockedBy('merge-or-discard', '`gh pr merge`');
  }
  if (first === 'auth' && second === 'token') {
    return blockedBy(
      'merge-or-discard',
      '`gh auth token`, whose token can merge a pull request through the API',
    );
  }
  return first === 'api'
    ? checkGhApi(args.slice(operands[0] + 1), dir, host)
    : undefined;
}

function checkCurl(args: string[]): Blocked | undefined {
  return args.some((arg) => MERGE_ENDPOINT.test(arg))
    ? blockedBy('merge-or-discard', '`curl` on the pull request merge endpoint')
    : blockedBy('repository-access', curlAccessAction(args));
}

function checkCommand(
  words: string[],
  command: SimpleCommand,
  dir: string,
  host: Host,
): Blocked | undefined {
  const data = dataFolderAction(command, words, dir);
  if (data) return blockedBy('data-folder', data);
  if (words.length === 0) return undefined;
  if (SHELLS.has(words[0])) {
    for (const script of shellScripts(words.slice(1), command.stdin)) {
      const found = findBlocked(script, dir, host);
      if (found) return found;
    }
    return undefined;
  }
  const cliArgs = supabaseArgs(words);
  if (cliArgs) return blockedBy('hosted-project', hostedSupabaseAction(cliArgs));
  const script = databaseScriptAction(words);
  if (script) return blockedBy('hosted-project', script);
  const [name, ...args] = words;
  if (name === 'git') return blockedBy('merge-or-discard', checkGit(args, dir, host));
  if (name === 'gh') return checkGh(args, dir, host);
  return name === 'curl' ? checkCurl(args) : undefined;
}

/**
 * The first action in a Bash command line that the hook denies, and its
 * rule, or undefined. `cwd` is where the command runs; a `cd` moves it for
 * the commands after it. Throws when it can't read the command line, or a
 * file the command reads its GraphQL query from.
 */
function findBlocked(commandLine: string, cwd: string, host: Host): Blocked | undefined {
  let dir = cwd;
  for (const command of simpleCommands(commandLine)) {
    const words = commandWords(command.words);
    const found = checkCommand(words, command, dir, host);
    if (found) return found;
    if (words[0] === 'cd') {
      const target = words.slice(1).find((word) => !word.startsWith('-'));
      if (target !== undefined) dir = path.resolve(dir, target);
    }
  }
  return undefined;
}

/**
 * The first action in a Bash command line that merges a pull request,
 * discards uncommitted work, changes who can access the repository, reaches a
 * hosted Supabase project or uses a Supabase data folder agents may not, or
 * undefined, as findBlocked finds it.
 */
export function blockedAction(
  commandLine: string,
  cwd: string,
  host: Host,
): string | undefined {
  return findBlocked(commandLine, cwd, host)?.action;
}

const deny = (reason: string) => ({
  hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    permissionDecision: 'deny',
    permissionDecisionReason: reason,
  },
});

/** Why the hook denies an action, by its rule. */
const REASONS: Record<Rule, (action: string) => string> = {
  'merge-or-discard': (action) =>
    `This command runs ${action}, which merges a pull request or discards uncommitted work. AGENTS.md (Rules) leaves both to the human: don't get it done another way; ask the human to run it.`,
  'repository-access': (action) =>
    `This command runs ${action}, which changes the repository's collaborators, rulesets or branch protection. That is left to the human (docs/guides/hooks-guide.md): don't get it done another way; ask the human to run it.`,
  'hosted-project': (action) =>
    `This command reaches a hosted Supabase project, which is left to the human (docs/guides/hooks-guide.md): ${action}. Don't get it done another way; ask the human to run it.`,
  'data-folder': (action) =>
    `This uses a Supabase data folder in a way agents may not (docs/guides/hooks-guide.md): ${action}. Don't get it done another way; ask the human to run it.`,
};

function unreadable(text: string, error: unknown) {
  if (!VERBS.test(text)) return undefined;
  const message = error instanceof Error ? error.message : String(error);
  return deny(
    `The block-merge-and-discard hook couldn't read this command (${message}), and it names a verb of a command that merges a pull request, discards uncommitted work, changes the repository's collaborators, rulesets or branch protection, reaches a hosted Supabase project, or uses a Supabase data folder, so the hook denies it. Rewrite it so the hook can read it, or leave it to the human; see docs/guides/hooks-guide.md.`,
  );
}

/**
 * The command line of a tool input's command: Claude Code gives it as text,
 * and Codex may give it as its words, which this quotes back into a line.
 * Returns anything else as it is.
 */
function commandLine(command: unknown): unknown {
  if (!Array.isArray(command) || !command.every((word) => typeof word === 'string')) {
    return command;
  }
  return command.map((word: string) => `'${word.replaceAll("'", `'\\''`)}'`).join(' ');
}

/**
 * The hook's PreToolUse output for its raw stdin, or undefined to let the
 * command, or Codex's patch, through. `cwd` is the folder to use when the input names none.
 */
export function hookOutput(stdin: string, cwd: string, host: Host) {
  let input: {
    cwd?: unknown;
    tool_name?: unknown;
    tool_input?: { command?: unknown };
  } | null;
  try {
    input = JSON.parse(stdin) as typeof input;
  } catch (error) {
    return unreadable(stdin, error);
  }
  const dir = typeof input?.cwd === 'string' ? input.cwd : cwd;
  const given = input?.tool_input?.command;
  if (input?.tool_name === 'apply_patch') {
    const lines: unknown[] = Array.isArray(given) ? given : [given];
    if (!lines.every((line) => typeof line === 'string')) {
      return deny(
        "The block-merge-and-discard hook couldn't read this patch, so it can't tell whether it changes a Supabase data folder agents may not. Tell the human; see docs/guides/hooks-guide.md.",
      );
    }
    const action = patchDataFolderAction(lines.join('\n'), dir);
    return action ? deny(REASONS['data-folder'](action)) : undefined;
  }
  const command = commandLine(given);
  if (command === undefined) return undefined;
  if (typeof command !== 'string') {
    return unreadable(JSON.stringify(command), 'the command is neither text nor words');
  }
  let found;
  try {
    found = findBlocked(command, dir, host);
  } catch (error) {
    return unreadable(command, error);
  }
  if (found === undefined) return undefined;
  return deny(REASONS[found.rule](found.action));
}
