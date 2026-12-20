import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

import {
  type Agent,
  failureOutput,
  type HookInput,
  hookOutput,
  type Repo,
} from './testEdit.ts';

// A PreToolUse hook that stops an agent's edit to a test file that exists on
// origin/main, so the agent says first whether the test or the app is wrong
// (docs/guides/hooks-guide.md). `--agent claude` asks the human; `--agent
// codex` denies, since Codex can't ask. Reads the hook input on stdin, and
// prints nothing to let the edit through. An error stops the edit too:
// failureOutput names what went wrong, and a usage error exits with code 2,
// which Claude Code treats as blocking.

const flag = process.argv.indexOf('--agent');
const agentArg = flag === -1 ? undefined : process.argv[flag + 1];
if (agentArg !== 'claude' && agentArg !== 'codex') {
  console.error('Usage: askBeforeTestEdit.ts --agent claude|codex');
  process.exit(2);
}
const agent: Agent = agentArg;

const git = (dir: string, ...args: string[]) =>
  execFileSync('git', ['-C', dir, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

// The nearest existing folder of a file, since a file the edit creates may
// sit in folders that don't exist yet.
function existingDir(file: string) {
  let dir = path.dirname(file);
  while (!existsSync(dir)) dir = path.dirname(dir);
  return dir;
}

// The file's real path, with symlinks resolved as git resolves the root.
function realPath(file: string) {
  if (existsSync(file)) return realpathSync(file);
  const dir = existingDir(file);
  return path.join(realpathSync(dir), path.relative(dir, file));
}

const repo: Repo = {
  cwd: process.cwd(),
  // Each worktree is its own root. Only a file outside any repository is
  // undefined; any other error, such as git refusing a repository it doesn't
  // trust, throws to failureOutput.
  locate(file) {
    const real = realPath(file);
    let root;
    try {
      root = git(existingDir(real), 'rev-parse', '--show-toplevel');
    } catch (error) {
      if (String((error as { stderr?: unknown }).stderr).includes('not a git repository')) {
        return undefined;
      }
      throw error;
    }
    const relative = path.relative(root, real);
    const outside =
      relative === '' ||
      relative === '..' ||
      relative.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relative);
    return outside
      ? undefined
      : { root, relative: relative.split(path.sep).join('/') };
  },
  // When git can't tell, as without an origin/main, it answers yes, so the
  // hook asks rather than lets the edit through.
  onMain({ root, relative }) {
    try {
      return (
        git(root, 'ls-tree', '--name-only', 'origin/main', '--', relative) !==
        ''
      );
    } catch {
      return true;
    }
  },
};

let result;
try {
  const input = JSON.parse(readFileSync(0, 'utf8')) as HookInput;
  result = hookOutput(
    agent,
    input,
    repo,
    process.env.CLAUDE_CODE_REMOTE === 'true',
  );
} catch (error) {
  result = failureOutput(agent, error);
}
if (result) console.log(JSON.stringify(result));
