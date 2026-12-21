import path from 'node:path';

// The production-data checks of the block-merge-and-discard hook
// (docs/guides/hooks-guide.md#keep-out-of-production-data): a command that
// names a path under supabase/data/, where the dev container mounts the
// hosted production data, or a Supabase CLI command that reaches a hosted
// project. Both read production personal data, which agents must not read
// (.devcontainer/devcontainer.json).

// The Supabase CLI's global options that take the next word as their value.
const SUPABASE_VALUED = new Set([
  '--workdir',
  '--profile',
  '--network-id',
  '--log-level',
  '--output',
  '-o',
  '--output-format',
  '--dns-resolver',
  '--agent',
  '--stack',
  '--completions',
]);
// The package runners, and those that run a package after a subcommand
// (`npm exec`, `pnpm dlx`) or, for pnpm and yarn, a local bin without one.
const RUNNERS = new Set(['npx', 'bunx', 'npm', 'pnpm', 'yarn']);
const RUNNER_SUBCOMMANDS = new Set(['exec', 'x', 'dlx']);
// The runner options that take the next word as their value.
const RUNNER_VALUED = new Set(['-p', '--package', '-c', '--call', '-w', '--workspace']);
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);

/**
 * The Supabase CLI arguments of a command's words, from its name on, or
 * undefined when it doesn't run the CLI: `supabase …`, or a package runner
 * such as `npx supabase …`, `npm exec -- supabase …` or `pnpm supabase …`.
 */
export function supabaseArgs([name, ...args]: string[]): string[] | undefined {
  if (name === 'supabase') return args;
  if (!RUNNERS.has(name)) return undefined;
  let i = 0;
  if (name !== 'npx' && name !== 'bunx') {
    while (i < args.length && args[i].startsWith('-')) i++;
    if (RUNNER_SUBCOMMANDS.has(args[i] ?? '')) i++;
  }
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] === '--') {
      i++;
      break;
    }
    if (RUNNER_VALUED.has(args[i])) i++;
    i++;
  }
  // A package may carry a version, `supabase@3.6.0`, or be a path to the bin.
  const pkg = path.posix.basename(args[i] ?? '').replace(/@[^@]*$/, '');
  return pkg === 'supabase' ? args.slice(i + 1) : undefined;
}

/** Whether a `--remote=<value>` names a database URL on this machine. */
function isLocalUrl(value: string) {
  try {
    return LOCAL_HOSTS.has(new URL(value).hostname);
  } catch {
    return false;
  }
}

/**
 * The Supabase CLI action of these arguments that reaches a hosted project,
 * or undefined: `link`, `db push`, `--linked`, and `--remote` unless its
 * value is a local database URL, since a bare `--remote` targets the linked
 * project and `--remote=<ref|branch>` a hosted one.
 */
export function hostedSupabaseAction(args: string[]): string | undefined {
  const operands: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--remote' || arg === '--linked' || arg.startsWith('--linked=')) {
      return `\`supabase ${arg}\` targets the linked hosted project`;
    }
    if (arg.startsWith('--remote=') && !isLocalUrl(arg.slice('--remote='.length))) {
      return '`supabase --remote=<value>` targets a hosted project';
    }
    if (SUPABASE_VALUED.has(arg)) i++;
    else if (!arg.startsWith('-')) operands.push(arg);
  }
  if (operands[0] === 'link') return '`supabase link` links a hosted project';
  return operands[0] === 'db' && operands[1] === 'push' ? '`supabase db push` targets the linked hosted project' : undefined;
}

/** Whether an absolute path lies in a `supabase/data` folder, or is one. */
const inDataFolder = (file: string) => /(^|\/)supabase\/data(\/|$)/.test(file);

/**
 * The first of these words and redirection targets that names a path under
 * supabase/data/, resolved from `dir`, or undefined. It reads a word whole,
 * the value after its first `=`, as in `--file=<path>`, and a value after a
 * leading `@`, as in `-F body=@<path>`.
 */
export function productionDataPath(words: string[], dir: string): string | undefined {
  return words.find((word) => {
    const value = word.slice(word.indexOf('=') + 1);
    return [word, value, value.replace(/^@/, '')].some((candidate) =>
      inDataFolder(path.posix.resolve(dir, candidate)),
    );
  });
}
