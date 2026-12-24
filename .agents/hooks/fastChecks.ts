// The core of the run-fast-checks hook (docs/guides/hooks-guide.md): when a
// turn's end runs the checks, which they are, and what a failure tells the
// agent. runFastChecks.ts feeds it the hook input, what git says of the work
// and the results of the npm scripts.

// The Stop hook input fields this hook reads. Claude Code and Codex both set
// stop_hook_active when the turn is already continuing because a Stop hook
// asked for it.
export type StopInput = { cwd?: string; stop_hook_active?: boolean };

// The npm scripts, in the order they run. Each is also a check of
// `npm run verify` (checks/verifyChecks.ts), the fast ones.
export const FAST_CHECKS = ['typecheck', 'lint', 'test:unit'] as const;

// The gitignored files `typecheck` needs and a build writes, as
// checks/verifyChecks.ts says. A fresh worktree has neither.
export const GENERATED_FILES = [
  'src/routeTree.gen.ts',
  'src/ui/cnTables.gen.ts',
] as const;

export type CheckResult = { name: string; ok: boolean; output: string };

// What one check's output may take of the agent's prompt. A failure lists its
// errors first and its summary last, so the cut keeps both ends.
const MAX_OUTPUT = 8000;

/**
 * Whether HEAD has commits that origin/main lacks, from a call that lists one.
 * When the call fails, as without an origin/main, it answers yes, so the hook
 * runs the checks rather than skips them.
 */
export function hasCommitsNotOnMain(listOne: () => string): boolean {
  try {
    return listOne() !== '';
  } catch {
    return true;
  }
}

/**
 * Whether the turn's end runs the checks: not when this hook already asked
 * the agent to continue, so a check that keeps failing can't loop forever.
 * Otherwise only when the checkout has work: uncommitted changes, which
 * `git status --porcelain` lists, or commits that are not on origin/main.
 */
export function shouldRun(
  input: StopInput,
  porcelainStatus: string,
  hasCommitsNotOnMain: boolean,
): boolean {
  return (
    input.stop_hook_active !== true &&
    (porcelainStatus.trim() !== '' || hasCommitsNotOnMain)
  );
}

function trimOutput(output: string): string {
  const text = output.trim();
  if (text.length <= MAX_OUTPUT) return text;
  const half = MAX_OUTPUT / 2;
  const cut = text.length - MAX_OUTPUT;
  return `${text.slice(0, half)}\n[… ${cut} characters cut …]\n${text.slice(-half)}`;
}

/** The prompt that tells the agent which checks failed, or undefined when none did. */
export function failureReport(results: CheckResult[]): string | undefined {
  const failed = results.filter((result) => !result.ok);
  if (failed.length === 0) return undefined;
  const sections = failed.map(
    ({ name, output }) => `\`npm run ${name}\` failed:\n${trimOutput(output)}`,
  );
  return [
    'The fast checks failed on the working tree. Fix the failures and continue.',
    ...sections,
  ].join('\n\n');
}
