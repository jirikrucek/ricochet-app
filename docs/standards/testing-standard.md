# Testing Standard

Rules for what data each test level may use, how tests reach a database, and how E2E tests cover the spec scenarios. The decision and its reasons are in [ADR 0011](../adr/ADR0011-tests-reach-only-a-local-supabase-with-seed-data.md).

## Test levels and their data

| Level | Files | Data | Reaches Supabase |
| --- | --- | --- | --- |
| Unit | `src/**/*.unit.test.ts(x)`, `tests/support/**/*.unit.test.ts`, `checks/**/*.unit.test.ts`, `tools/**/*.unit.test.ts`, `evals/**/*.unit.test.ts`, `.github/scripts/**/*.unit.test.ts`, `.agents/hooks/**/*.unit.test.ts` | **Mock data** built in the test or in a test helper | Never |
| Integration | `src/**/*.integration.test.ts` | **Seed data** in the local Supabase | Local only |
| E2E | `tests/e2e/**/*.spec.ts` | **Seed data** in the local Supabase | Local only |

- **Unit tests use mock data only.** They never reach the network; a component test mocks the `data-access/api` function it uses, and an `api` test passes in a fake client (loading `supabaseClient.ts` needs the two `VITE_SUPABASE_*` variables, so the test stubs them first). A component unit test gets a fresh `QueryClient` with `retry: false`.
- **Integration and E2E tests run against the local Supabase** (`supabase start`), loaded with the migrations and `supabase/seed.sql`. They only read the shared seed, so they can run in parallel. A test that needs to prove a write is refused may try it, but must assert that the data is unchanged afterwards.
- **E2E tests intercept Supabase requests only for states the seed data can't produce**, such as an empty table, a server error, or a specific subset of rows. Everything else goes to the real local API.
- **Production data is never used by any test.** It is never committed, never copied into the seed, a fixture, an issue, a pull request or a comment, and never loaded into a local or CI database. Production data scripts live in the gitignored `supabase/data/` ([what its folders may hold](../guides/deployment-guide.md#loading-production-data)).
- **Seed data and mock data are fictional.** Don't reuse real people's names from production data.

## Spec scenarios

- Every scenario in force has an E2E test: each scenario in `openspec/specs/`, and each scenario of an ADDED or MODIFIED requirement in an active change under `openspec/changes/`.
- The test is titled with the scenario name, verbatim, and the innermost `test.describe` around it is titled with the requirement name, verbatim. The E2E report then reads like the spec, and the coverage is checkable.
- Only a scenario with an Examples table may instead have one or more tests per example, each titled `<scenario name>: <example>`. A scenario tested in several ways without an Examples table gets one test that covers them all.
- Every E2E test covers a scenario in force, except an **internals test**. The specs then describe all the user-facing behaviour the E2E suite protects, so the app's behaviour can be rebuilt from them ([#98](https://github.com/jirikrucek/ricochet-app/issues/98)). A test that checks behaviour no scenario states gets a scenario, through an OpenSpec change, or folds into the test of a scenario that already implies it, when that behaviour passes the three tests of the [Triage Guide's Scenario tests](../guides/triage-guide.md#scenario-tests). Otherwise it becomes a unit or integration test, or an internals test when nothing below a browser reproduces it.
- An **internals test** lives in `tests/e2e/internals/` and checks how the app or its test setup is built, such as a shared UI component or the page error fixture, or guards a `bug` that nothing below a browser reproduces. It never stands in for a scenario that passes the three tests of the [Triage Guide's Scenario tests](../guides/triage-guide.md#scenario-tests). Its file starts with a comment saying why no scenario covers it, and links the bug issue it guards, if any.
- `npm run spec:coverage` (also run by `npm run spec:validate`) fails on every scenario in force without such a test, and on every E2E test outside `tests/e2e/internals/` that covers no scenario. Unit and integration tests may cover a scenario too, but don't count for it.

## Reaching the database

- Every test that reaches a database gets its URL and publishable key, or the Postgres `DB_URL` for a test that queries the database directly, from `tests/support/localSupabaseEnv.ts`. It reads `supabase status -o json` and refuses any host other than `127.0.0.1` or `localhost`.
- The Vitest integration project and Playwright (its global setup and the web server wrapper) put those values in the process environment. Process variables take precedence over `.env*` files, so a `.env.local` pointing at a shared project can't reach a test run.
- A test that reaches a database never hand-writes connection settings (URLs, keys), in the test or in a config.

## Seed data

- `supabase/seed.sql` holds the fictional rows that integration and E2E expectations depend on.
- When a test relies on a count or an edge case in the seed, a seed integration test checks it, so a later edit to the seed fails there first.
- Every new table that tests depend on gets fictional rows in `supabase/seed.sql`.

## E2E page errors

- Every E2E spec imports `test` and `expect` from `tests/e2e/fixtures.ts`, never from `@playwright/test`. ESLint rejects the direct import in `tests/e2e/**/*.spec.ts`.
- The fixture fails a test on any console error or uncaught error in the page. The preview server sends the production headers from `vercel.json`, so a Content Security Policy violation, which the browser logs as a console error, fails the test too.
- The fixture also fails a test on any report to Sentry: an event, or a log at level `error` or `fatal`. The E2E Sentry DSN points at the preview server, so the fixture sees every report and none leaves the machine. A test's own route for the envelopes doesn't hide them from it.
- A test that causes an error on purpose, such as a request it makes fail, allows exactly that error with `allowConsoleErrors(pattern)` in its own body. The pattern names the status and the request path, so any other error still fails the test. A Content Security Policy violation fails the test even when a pattern matches it.
- A test that causes a report to Sentry on purpose, such as the event for a query it makes fail, allows exactly that report with `allowSentryReports(pattern)` in its own body. The pattern is matched against the report as JSON (an event without its breadcrumbs, or one log entry) and names what failed, such as the query key: `/"queryKey":\["players_sorted"/`.

## E2E accessibility

- The fixture in `tests/e2e/fixtures.ts` also fails a test on any axe violation of WCAG 2.2 levels A and AA, on each open page of the app in the state the test ends in, an open sheet, popover or menu included. It waits for running animations to finish first, so a fade doesn't count as low contrast. No test needs to call it.
- Fix the app, not the test: no pattern allows an axe violation. A rule axe gets wrong for this app is turned off in the fixture, with the reason next to it.
- JSX is also checked statically: `npm run lint` runs the recommended rules of `eslint-plugin-jsx-a11y-x` on `src/**/*.tsx`. Turn a rule off only on its line, with `// eslint-disable-next-line <rule> -- <reason>`, when the rendered element is accessible and the rule can't tell: an element template whose props are merged in later, or a non-interactive element that takes focus on purpose, such as a tooltip trigger.

## E2E page loads

- Page loads don't depend on the internet. The app bundles third-party assets (webfonts, CDN scripts) instead of loading them from another host, as it does with the Inter font and the flags ([ADR 0006](../adr/ADR0006-language-selector-uses-native-labels-and-flags.md)). Such a request holds up every `page.goto`, and a slow host fails the test.
- A test that measures layout opens the page with `openAt` or `openOverview`. They wait for the fonts to load, so the test measures the final text widths.

## Test quality

- A test asserts what the code's users can observe (a role, a size, a returned value), so it goes red when that behaviour breaks and stays green when only the internals change. Before relying on a new guard, break the behaviour it guards and watch it go red. A test that sets up the fix itself proves nothing: the sheet internals test once added the workaround class it was meant to guard, and passed with the bug.
- Mock external I/O only (a CLI call, `fetch`), never the unit under test.
- Every test has a non-trivial assertion. No `expect(true).toBe(true)` and no empty test bodies.
- No skipped, focused, todo or conditional tests in committed code. ESLint's `no-restricted-properties` rule rejects `skip`, `only`, `fixme`, `todo`, `skipIf` and `runIf` on `it`, `describe` and `test`. Its `no-restricted-syntax` rule also rejects Playwright's `test.describe.skip`, `test.describe.only` and `test.describe.fixme`, and `xit` and `xdescribe`. Playwright's `forbidOnly: true` fails a run that holds an `.only`.
- E2E tests assert structure (roles, attributes, sizes), never pixels, because screenshots differ per OS ([ADR 0009](../adr/ADR0009-e2e-tests-do-not-use-pixel-snapshots.md)). ESLint rejects `toHaveScreenshot` and `toMatchSnapshot` in `tests/e2e`.
- An E2E test waits for a condition (a locator, a response or a URL), never a fixed time. ESLint's `no-restricted-syntax` rule rejects `waitForTimeout` in `tests/e2e`.
- A flaky test is a bug. Open a `bug` issue for it, and never rely on a re-run passing. Playwright's `retries` is set to 0 in `playwright.config.ts`, and `trace: 'retain-on-failure'` keeps a trace of each failing test in the HTML report.
- An agent edits an existing test, one the [test-edit hook](../guides/hooks-guide.md#ask-before-a-test-edit) counts as a test (its **What counts as a test** says which), with its file-edit tool (`Edit` or `Write` in Claude Code, `apply_patch` in Codex), never through a shell command, so the hook sees the edit.
