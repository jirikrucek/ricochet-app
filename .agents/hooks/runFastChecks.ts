import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  type CheckResult,
  FAST_CHECKS,
  failureReport,
  GENERATED_FILES,
  shouldRun,
  type StopInput,
} from './fastChecks.ts';

// A Stop hook that runs the fast checks when an agent ends a turn in a checkout
// with uncommitted changes or commits that are not on origin/main, so a
// regression shows up in that turn and not in CI (docs/guides/hooks-guide.md).
// Reads the hook input on stdin. Exit code 0 lets the turn end. Exit code 2
// with the failures on stderr makes Claude Code and Codex continue the turn
// with that text as the prompt. Any other error exits 1, which neither agent
// treats as blocking.

const git = (dir: string, ...args: string[]) =>
  execFileSync('git', ['-C', dir, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

// When git can't tell, as without an origin/main, it answers yes, so the hook
// runs the checks rather than skips them.
function hasCommitsNotOnMain(root: string) {
  try {
    return git(root, 'rev-list', '--max-count=1', 'origin/main..HEAD') !== '';
  } catch {
    return true;
  }
}

function runScript(root: string, name: string): CheckResult {
  const run = spawnSync('npm', ['run', '--silent', name], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (run.error) throw run.error;
  return {
    name,
    ok: run.status === 0,
    output: `${run.stdout}${run.stderr}`,
  };
}

try {
  const input = JSON.parse(readFileSync(0, 'utf8')) as StopInput;
  const root = git(input.cwd ?? process.cwd(), 'rev-parse', '--show-toplevel').trim();
  const status = git(root, 'status', '--porcelain');
  if (!shouldRun(input, status, hasCommitsNotOnMain(root))) process.exit(0);

  const results: CheckResult[] = [];
  // The build writes the generated files `typecheck` needs. Its failure is the
  // report, since `typecheck` would only fail on the missing files.
  if (GENERATED_FILES.some((file) => !existsSync(path.join(root, file)))) {
    const build = runScript(root, 'build');
    results.push(build);
    if (!build.ok) {
      console.error(failureReport(results));
      process.exit(2);
    }
  }
  for (const name of FAST_CHECKS) results.push(runScript(root, name));

  const report = failureReport(results);
  if (report) {
    console.error(report);
    process.exit(2);
  }
} catch (error) {
  console.error(`The run-fast-checks hook could not run: ${String(error)}`);
  process.exit(1);
}
