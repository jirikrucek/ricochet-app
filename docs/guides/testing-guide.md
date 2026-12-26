# Testing Guide

The Playwright suite in `tests/e2e` runs the same way on a macOS host, in the dev container and in GitHub Actions, except for the [network it runs in](#the-runs-own-network). It builds the app into `dist-e2e/` and serves it with `vite preview` on `127.0.0.1:4173`, or in a worktree on a port of its own ([Git Guide](git-guide.md#worktrees)). Set `E2E_PORT` to use another port. The run fails fast if the port is already taken in that network. It uses a production build, not `vite dev`, because every test loads the page in a fresh browser context: the dev server serves hundreds of unbundled modules per load, and parallel workers timed those loads out.

Which data each test level may use is set by `docs/standards/testing-standard.md` (see [ADR 0011](../adr/ADR0011-tests-reach-only-a-local-supabase-with-seed-data.md)).

An agent's edit to a test that exists on `origin/main` stops for the human first, and shell edits get past that check ([Hooks Guide](hooks-guide.md#ask-before-a-test-edit)).

When an agent ends a turn in a checkout with work to check, a hook runs `npm run typecheck`, `npm run lint` and `npm run test:unit`, and the agent continues the turn on a failure; integration and E2E tests stay with `npm run verify` and CI ([Hooks Guide](hooks-guide.md#run-the-fast-checks)).

## Driving Playwright outside the suite

For a screenshot or a quick look at a page outside the test suite, reuse the Chromium that `npm run test:e2e:setup` installed in `.playwright-browsers`. The `test:e2e*` scripts point Playwright at it; any other script or `npx playwright` command must do so itself, or it downloads another Chromium into `~/.cache`:

```sh
PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" npx playwright screenshot http://127.0.0.1:4173/players players.png
```

## A test fails with "The page logged or reported errors"

Every E2E test fails on a console error, an uncaught error, or a report to Sentry (see `docs/standards/testing-standard.md`). The failure lists each error, with the URL of the request or script behind it, and each report as a `Sentry event:` or `Sentry log (error):` line. Read it as one of four cases:

- **A Content Security Policy violation** ("violates the following Content Security Policy directive"): the app reaches an origin `vercel.json` doesn't allow. Production would block it too, so add the origin to `connect-src` (see `docs/guides/deployment-guide.md`), or drop the request.
- **A failure the test causes on purpose**, such as an intercepted 500: allow the browser's log of it with `allowConsoleErrors(/status of 500 .*\/rest\/v1\/rpc\/players_sorted/)`, naming the status and the path. A failed query is reported to Sentry too, with its key after the message (`{"queryKey":["players_sorted",…]}`), so also allow it with `allowSentryReports(/"queryKey":\["players_sorted"/)`.
- **"No Sentry client on … to flush"**: at teardown the fixture sends what Sentry still buffers, through the client the SDK keeps on `window.__SENTRY__`. If the app started fine, a `@sentry/react` upgrade moved that client; update `SentryCarrier` in `tests/e2e/fixtures.ts`, and the flush-time log case in `tests/e2e/internals/fixtures.spec.ts`, to the SDK's new layout.
- **Anything else**: a real error in the app. Fix the app, not the test.

## A test fails with "The page has accessibility violations"

Every E2E test fails on an axe violation of WCAG 2.2 A or AA, scanned when the test ends (see `docs/standards/testing-standard.md`). Each line names the rule, the page, the element's selector, and what axe measured, for example `axe color-contrast on …/players: … .bg-primary: … contrast of 3.51 (foreground color: #ffffff, background color: #ff385c …)`. Look the rule up at `https://dequeuniversity.com/rules/axe/` and fix the element. For a contrast failure, use the colour token DESIGN.md gives that component: the default button once failed because it used `primary` where DESIGN.md specifies `primary-aa`.

A failure that reads "The accessibility check could not run on …" is not a violation: axe couldn't scan the page, for example because it was replaced while the scan ran. Make the test wait for the navigation it starts before it ends.

## `npm run spec:coverage` fails

The check (`checks/checkScenarioCoverage.ts`, also run by `npm run spec:validate`) reads the specs with the OpenSpec CLI and the tests with `playwright test --list`, and fails in one of these ways:

- **A scenario has no E2E test, or an E2E test covers no scenario**: follow the **Spec scenarios** rules in `docs/standards/testing-standard.md`. The failure lists each scenario as `spec › requirement › scenario` and each test as `file › describe › title`.
- **Every test in `tests/e2e/internals/` is listed as covering no scenario**: the check reads each test's file from the title Playwright gives the file's suite in its JSON report, a path relative to `tests/e2e`. If a Playwright upgrade changed that title, update `isInternalsTest` in `checks/scenarioCoverage.ts`. The check fails closed, so no test goes unchecked meanwhile.
- **"openspec status lists no proposal artifact"**: the OpenSpec CLI or the change schema no longer names the proposal `proposal`. Update `isProposalDone` in `checks/scenarioCoverage.ts` to the new schema.

## Base UI and React Hook Form in tests

The UI primitives come from Base UI ([ADR 0015](../adr/ADR0015-shadcn-components-use-base-ui-primitives.md)) and the forms from React Hook Form. Each behaves in a way that makes a straightforward test fail, or pass for the wrong reason:

- **Focus moves after each Tab, not at once.** A dialog's focus guard needs a moment to wrap focus, and back-to-back `page.keyboard.press('Tab')` calls outrun it. Wait for focus to move before the next press, as the focus tests in `tests/e2e/players/filters-sheet.spec.ts` and `tests/e2e/app/navigation.spec.ts` do.
- **An open modal hides the page from the accessibility tree.** While a modal sheet or menu is open, `getByRole('table')` or `getByRole('button', …)` finds nothing behind it. Find those elements with a CSS locator instead, as `tests/e2e/players/filters-panel.spec.ts` does with `page.locator('table')`.
- **A Select option needs a hover before its click in jsdom.** Base UI ignores a click on an option that was never hovered, so send `fireEvent.mouseMove(option)` before `fireEvent.click(option)`, as the `choose` helper in `src/modules/players/ui/list-filters/ListFilters.unit.test.tsx` does.
- **A form submits asynchronously.** React Hook Form's `handleSubmit` validates before it calls the handler, so after clicking submit, `await waitFor(…)` for the handler's effect instead of asserting straight away.

## Local Supabase

Integration and E2E tests run against a local Supabase loaded with the migrations and the fictional **seed data** in `supabase/seed.sql`. Unit tests don't need it. In every environment:

- Docker must be running.
- `npm run test:integration`, `npm run test:e2e` and `npm run test:all` start Supabase when it isn't running: `tests/support/startLocalSupabase.ts` runs `npx supabase start` before the test runner, and does nothing when Supabase already runs. The first start downloads the images and can take several minutes. Supabase keeps running until `npx supabase stop`.
- `npm run test:e2e` first checks that `npm run test:e2e:setup` installed Chromium in `.playwright-browsers`, with `tests/support/checkPlaywrightBrowser.ts`: when it is missing, the command exits at once, before it starts Supabase, naming `npm run test:e2e:setup`.
- If Docker isn't running, those scripts fail fast with "Could not start the local Supabase". When a port of the stack is already in use, that error names it. Running `vitest` or `playwright test` directly starts nothing: they fail fast with "Local Supabase is not running" until you run `npx supabase start`.

How the tests get the connection: `tests/support/localSupabaseEnv.ts` runs `supabase status -o json` and takes its `API_URL` and `PUBLISHABLE_KEY` (and `DB_URL`, for the RLS integration test, which passes it to `supabase db query --remote=<url> --read-only`). It refuses any host other than `127.0.0.1` or `localhost`. These are resolved when a run starts, not when a config loads, so unit tests and `playwright test --list` need no Supabase. A Vitest global setup (`tests/support/vitestLocalSupabase.ts`) puts the values in the process environment for the integration project. Playwright does the same with a global setup for the specs, and `tests/support/runWithLocalSupabaseEnv.ts` builds and serves the app with them. Process variables take precedence over `.env*` files, so your `.env.local` doesn't affect test runs, even if it points at the shared project. The rule for connection settings is in `docs/standards/testing-standard.md`.

To restore the seed data, for example after editing `supabase/seed.sql` or a migration, run `npx supabase db reset`. It re-applies all migrations and the seed. After a migration change, also run `npm run supabase:types` to regenerate `src/db/supabase.types.ts`.

### The run's own network

`npm run test:e2e` runs Playwright, its browser and its web server in a Linux network namespace of their own (`tests/support/runInOwnNetwork.ts`), because Chromium cancels waiting requests with `net::ERR_NETWORK_CHANGED` when the machine's network interfaces change, as they do when a Docker container starts or stops ([#701](https://github.com/jirikrucek/ricochet-app/issues/701)). Inside it, the run reaches the local Supabase API at its usual address and nothing else over the network, and nothing outside reaches a server it starts. To open Playwright's UI mode from a browser outside it, run `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" npx playwright test --ui-host=127.0.0.1` with the local Supabase running.

Where the machine can't make a namespace, as on macOS and possibly on the GitHub runner, the command says so and uses the machine's network. If a test then fails with `net::ERR_NETWORK_CHANGED`, check whether a container started or stopped during the run.

### Worktrees

A local session runs `test:e2e` in a git worktree of its own, with its own Supabase stack and E2E port ([Git Guide](git-guide.md#worktrees)). Each `test:e2e` runs its own Playwright workers (`playwright.config.ts`), so several at once share the machine's memory and CPUs: when page loads stall or time out, check the available memory (the `available` column of `free -m` in the dev container) and run fewer at a time.

## macOS

```sh
npm ci
npm run test:e2e:setup   # downloads Chromium into .playwright-browsers
# needs Docker Desktop (or another Docker engine) running; starts Supabase if needed
npm run test:e2e
```

If `.playwright-browsers` was filled by an older dev container (Linux build), delete it first. Playwright treats it as already installed and skips the macOS download.

If `npm ci` fails with `ESTRICTALLOWSCRIPTS`, see the install-script gaps in the [Dependencies Guide](dependencies-guide.md#install-scripts).

## Dev container (Ubuntu)

Open the repo with **Dev Containers: Clone Repository in Container Volume**, so the checkout (with `node_modules` and `.playwright-browsers`) lives in a Docker volume and the host and the container never share binaries. Don't use **Reopen in Container** on a host checkout. The container setup runs in two steps: `updateContentCommand` runs `npm ci` (VS Code waits for it before starting the extensions), and `postCreateCommand` installs the system libraries Chromium needs and runs `npm run test:e2e:setup` (VS Code does not wait for it, so Playwright tests can fail with a missing-browser error until it finishes). If `npm ci` fails, the container opens in recovery mode: read the creation log, fix the cause, and rebuild. `/home/vscode` is a named volume, so the Claude Code and GitHub CLI logins survive a rebuild. The container runs its own Docker engine (the `docker-in-docker` feature), so after a rebuild it has no Supabase containers; `npm run test:e2e` (or `test:integration`, `test:all`) starts them on its first run.

## GitHub Actions

The Verification checks workflow (`.github/workflows/verification-checks.yml`) runs the integration and E2E tests in a job of their own (see the [GitHub Automation Guide](github-automation-guide.md) for the others), which installs the Supabase CLI with `supabase/setup-cli` (at the version in `package-lock.json`), starts Supabase in the background while `npm ci` and the Playwright browser install run, and excludes the services the tests don't need to cut start-up time. The tests read the URL and key through the same helper, so the workflow needs no secrets. It then runs `npm run test:integration` and `npm run test:e2e` on `ubuntu-latest`, with the same number of Playwright workers as locally (`playwright.config.ts`). A report is uploaded as an artifact when a run fails.
