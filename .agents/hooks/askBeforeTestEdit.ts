import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  type Agent,
  type HookInput,
  isTestFile,
  stopOutput,
  touchedFiles,
} from './testEdit.ts';

// A PreToolUse hook that stops an agent's edit to a test file that exists on
// origin/main, so the agent says first whether the test or the app is wrong
// (docs/guides/hooks-guide.md). `--agent claude` asks the human; `--agent
// codex` denies, since Codex can't ask. A Claude Code cloud session
// (CLAUDE_CODE_REMOTE=true) has no human to answer, so it passes there.
// Reads the hook input on stdin, prints nothing to let the edit through.

const agentArg = process.argv[process.argv.indexOf('--agent') + 1];
if (agentArg !== 'claude' && agentArg !== 'codex') {
  console.error('Usage: askBeforeTestEdit.ts --agent claude|codex');
  process.exit(1);
}
const agent: Agent = agentArg;

if (process.env.CLAUDE_CODE_REMOTE === 'true') process.exit(0);

const input = JSON.parse(readFileSync(0, 'utf8')) as HookInput;
const cwd = input.cwd ?? process.cwd();

const git = (dir: string, ...args: string[]) =>
  execFileSync('git', ['-C', dir, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();

// The nearest existing folder of a file, since a file the edit creates may
// sit in folders that don't exist yet.
function existingDir(file: string) {
  let dir = path.dirname(file);
  while (!existsSync(dir)) dir = path.dirname(dir);
  return dir;
}

// The file's path relative to its repository's root, or undefined outside a
// repository. Each worktree is its own root.
function repoPath(file: string) {
  try {
    const root = git(existingDir(file), 'rev-parse', '--show-toplevel');
    const relative = path.relative(root, file);
    return relative.startsWith('..') ? undefined : relative.split(path.sep).join('/');
  } catch {
    return undefined;
  }
}

// Whether origin/main has the file. When git can't tell, as without an
// origin/main, it answers yes, so the hook asks rather than lets through.
function onMain(file: string, relative: string) {
  try {
    return git(existingDir(file), 'ls-tree', '--full-tree', '--name-only', 'origin/main', '--', relative) !== '';
  } catch {
    return true;
  }
}

const existingTests = touchedFiles(agent, input)
  .filter((file) => !file.creates)
  .map((file) => path.resolve(cwd, file.path))
  .flatMap((file) => {
    const relative = repoPath(file);
    return relative && isTestFile(relative) && onMain(file, relative)
      ? [relative]
      : [];
  });

if (existingTests.length > 0) {
  console.log(JSON.stringify(stopOutput(agent, existingTests)));
}
