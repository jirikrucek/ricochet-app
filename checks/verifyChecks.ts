// The checks `npm run verify` runs, in order: the automated phase of the
// Definition of Done (AGENTS.md). Each is an npm script. The `build` check
// comes first because the build generates the gitignored
// src/routeTree.gen.ts that `typecheck` needs. verification-checks.yml runs
// the same scripts in separate jobs, and verifyChecks.unit.test.ts fails
// when the two lists differ (GitHub Automation Guide).
export const verifyChecks = [
  'build',
  'typecheck',
  'lint',
  'format:check',
  'lint:workflows',
  'spec:validate',
  'design:lint',
  'docs:check',
  'conventions:check',
  'test:unit',
  'test:integration',
  'test:e2e',
] as const;

export type CheckResult = { name: string; ok: boolean; detail: string };

/**
 * Runs every check, one after the other, even after one fails, so a single
 * run shows every failure. `run` returns the check's exit code, or the
 * reason it has none, such as that it did not start.
 */
export function runChecks(
  names: readonly string[],
  run: (name: string) => number | string,
): CheckResult[] {
  return names.map((name) => {
    const outcome = run(name);
    return outcome === 0
      ? { name, ok: true, detail: '' }
      : {
          name,
          ok: false,
          detail: typeof outcome === 'number' ? `exit ${outcome}` : outcome,
        };
  });
}

/** One `OK` or `NOK` line per check, in the order they ran. */
export function reportLines(results: readonly CheckResult[]): string[] {
  return results.map(({ name, ok, detail }) =>
    ok ? `OK   ${name}` : `NOK  ${name} (${detail})`,
  );
}
