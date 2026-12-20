# Testing Guide

The Playwright suite in `tests/e2e` runs the same way on a macOS host, in the dev container and in GitHub Actions. It builds the app into `dist-e2e/` and serves it with `vite preview` on `127.0.0.1:4173`, or in a worktree on a port of its own ([Worktrees](#worktrees)). Set `E2E_PORT` to use another port. The run fails fast if the port is already taken. It uses a production build, not `vite dev`, because every test loads the page in a fresh browser context: the dev server serves hundreds of unbundled modules per load, and parallel workers timed those loads out.

Which data each test level may use is set by `docs/standards/testing-standard.md` (see [ADR 0011](../adr/ADR0011-tests-reach-only-a-local-supabase-with-seed-data.md)).

An agent's edit to a test that exists on `origin/main` stops for the human first, and shell edits get past that check ([Hooks Guide](hooks-guide.md#ask-before-a-test-edit)).

When an agent ends a turn that left changes in the working tree, a hook runs `npm run typecheck`, `npm run lint` and `npm run test:unit`, and the agent continues the turn on a failure; integration and E2E tests stay with `npm run verify` and CI ([Hooks Guide](hooks-guide.md#run-the-fast-checks)).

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
- If Docker isn't running, those scripts fail fast with "Could not start the local Supabase". Running `vitest` or `playwright test` directly starts nothing: they fail fast with "Local Supabase is not running" until you run `npx supabase start`.

How the tests get the connection: `tests/support/localSupabaseEnv.ts` runs `supabase status -o json` and takes its `API_URL` and `PUBLISHABLE_KEY` (and `DB_URL`, for the RLS integration test, which passes it to `supabase db query --remote=<url> --read-only`). It refuses any host other than `127.0.0.1` or `localhost`. These are resolved when a run starts, not when a config loads, so unit tests and `playwright test --list` need no Supabase. A Vitest global setup (`tests/support/vitestLocalSupabase.ts`) puts the values in the process environment for the integration project. Playwright does the same with a global setup for the specs, and `tests/support/runWithLocalSupabaseEnv.ts` builds and serves the app with them. Process variables take precedence over `.env*` files, so your `.env.local` doesn't affect test runs, even if it points at the shared project. The rule for connection settings is in `docs/standards/testing-standard.md`.

To restore the seed data, for example after editing `supabase/seed.sql` or a migration, run `npx supabase db reset`. It re-applies all migrations and the seed. After a migration change, also run `npm run supabase:types` to regenerate `src/db/supabase.types.ts`.

### Worktrees

A local session works in a git worktree of its own ([AGENTS.md](../../AGENTS.md#2-branch)), so several sessions can each keep their own branch and run `npm run verify` at the same time. Create one, on a new branch off `origin/main`, with:

```sh
npm run worktree:add -- <branch>   # e.g. chore/407-worktrees-per-session
```

It creates the worktree beside the main checkout, in a folder named after the checkout and the branch, `/` as `-` (`/workspaces/ricochet-app-chore-407-worktrees-per-session` in the dev container), so ESLint, Vitest and Prettier in the main checkout never scan it. It runs `npm ci`, copies the main checkout's `.env.local` when there is one, with a URL of the main checkout's local Supabase API moved to the worktree's, and links `.playwright-browsers` to the main checkout's, so `npm run verify` needs no other setup there. If a step fails, it prints how to remove what it made.

Each worktree gets a slot from 1 to 9, the lowest no other worktree holds (two runs started together take turns, so each gets its own), and `tools/git/worktreeEnv.ts` writes it, as `WORKTREE_SLOT`, and the settings below to the worktree's gitignored `supabase/.env.local`:

- **Its own Supabase stack**: the worktree's folder name as `SUPABASE_PROJECT_ID`, shortened with a hash to the 40 characters the Supabase CLI keeps, so its Docker containers and volumes are its own, and every port in `supabase/config.toml` plus 100 per slot (slot 1 serves the API on `54421` and the database on `54422`). The Supabase CLI reads this file on every command run in the worktree, so `npx supabase start`, `status` and `db reset` there reach only its stack, and `tests/support/localSupabaseEnv.ts` finds it with no change. The stack starts on the worktree's first `test:integration` or `test:e2e` run.
- **Its own E2E port**: `4173` plus the slot, read by `playwright.config.ts`. `E2E_PORT` in the environment still wins.

The main checkout has no such file, so it keeps the `ricochet-app` stack, its ports in `supabase/config.toml`, and `4173`.

Start each command you run in a worktree with `cd <worktree path> &&`, because a shell that resets its working directory between calls, as the Bash tool of a coding agent does, returns to the main checkout, and a command without the `cd` then works on the main checkout and its `main` branch.

Remove a worktree with:

```sh
npm run worktree:remove -- <branch>   # or its path; --force also drops uncommitted changes
```

It stops the worktree's Supabase stack with `npx supabase stop --no-backup`, which deletes its Docker containers and volumes, then runs `git worktree remove`, which deletes the folder with its gitignored files, the copied `.env.local` included. It stops only the project `worktree:add` derived from the worktree's folder, never another worktree's or the main checkout's. It keeps the branch: delete it with `git branch -D <branch>`. Step 11 (Merge) of the [Change Workflow](../../AGENTS.md#change-workflow) runs both once the PR is merged. Removing a worktree with `git worktree remove` alone leaves its stack running: find it in `docker ps` as `supabase_db_<id>`, and stop it with `npx supabase stop --no-backup --project-id <id>`.

A worktree's `.git` file holds a path that contains the branch name, `/` as `-`. A bulk text replacement that matches part of the branch name rewrites that path, and every git command in the worktree then fails because the file no longer points to a valid repository. List the files of a bulk edit with `git grep -l`, which reads tracked files only, and not with a recursive `grep` or `find`.

Each `test:e2e` still runs 7 Playwright workers, so several at once share the machine's CPUs: when parallel runs time out, run fewer at a time.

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

The Verification checks workflow (`.github/workflows/verification-checks.yml`) runs the integration and E2E tests in a job of their own (see the [GitHub Automation Guide](github-automation-guide.md) for the others), which installs the Supabase CLI with `supabase/setup-cli` (at the version in `package-lock.json`), starts Supabase in the background while `npm ci` and the Playwright browser install run, and excludes the services the tests don't need to cut start-up time. The tests read the URL and key through the same helper, so the workflow needs no secrets. It then runs `npm run test:integration` and `npm run test:e2e` on `ubuntu-latest`, where Playwright uses 4 workers (one per vCPU, set in `playwright.config.ts`) instead of the 7 used locally. A report is uploaded as an artifact when a run fails.
