// The checks `npm run verify` runs, in order: the automated phase of the
// Definition of Done (AGENTS.md). Each is an npm script (package.json), and
// the comment above it says what it checks. The `build` check comes first
// because the build generates the gitignored src/routeTree.gen.ts and
// src/ui/cnTables.gen.ts that `typecheck` needs. verification-checks.yml runs
// the same scripts in separate jobs, and verifyChecks.unit.test.ts fails when
// the two lists differ (GitHub Automation Guide).
export const verifyChecks = [
  // The app builds for production (Vite).
  'build',
  // The JavaScript that dist/index.html loads at first is within the size
  // budget (Dependencies Standard). Needs the build's dist/.
  'bundle:check',
  // No TypeScript type errors in the app (tsconfig.app.json) and in what runs
  // in Node (tsconfig.node.json).
  'typecheck',
  // ESLint rules, among them React hooks, accessibility in JSX and which
  // folder may import which. `npm run lint:fix` fixes some failures.
  'lint',
  // Files are formatted as Prettier writes them. `npm run format` fixes it.
  'format:check',
  // No job that holds a write permission runs third-party code, and no unsafe
  // patterns, such as template injection, in the GitHub Actions setup under
  // .github/ (zizmor, needs Docker).
  'lint:workflows',
  // OpenSpec specs and changes are valid in strict mode, every spec scenario
  // has an E2E test, and every E2E test outside tests/e2e/internals/ covers a
  // scenario.
  'spec:validate',
  // DESIGN.md is a well-formed design file, such as with no broken token
  // reference. Warnings, such as low contrast, don't fail it.
  'design:lint',
  // General docs and specs reference existing paths, the triage guide's
  // Covers column matches every tracked file, and no passage of the docs is
  // copied into another since the merge base with main.
  'docs:check',
  // The skills lockfile, references, repo-local folder boundaries, and
  // skills guide agree with the installed skills, and each cell of the
  // AGENTS.md Rules table keeps its word budget.
  'harness:check',
  // The branch name follows Conventional Branch, and its commit messages
  // follow Conventional Commits.
  'conventions:check',
  // Every migration the branch adds is newer than those on main, so Production
  // can apply it. Warns when the branch changes one that is on main (Security
  // Standard).
  'migrations:check',
  // Every dependency in the lockfiles has a license compatible with AGPL-3.0
  // (Dependencies Guide).
  'licenses:check',
  // Vitest tests that need no Supabase: app logic, components, and the
  // repository's own checks and scripts.
  'test:unit',
  // Vitest tests against a local Supabase (needs Docker): data queries,
  // database constraints, access rules and seed data.
  'test:integration',
  // Playwright tests of the built app in Chromium against a local Supabase
  // (needs Docker). A test also fails on a console or Sentry error, or a WCAG
  // 2.2 A or AA accessibility violation.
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
