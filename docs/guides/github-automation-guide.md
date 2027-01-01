# GitHub Automation Guide

What runs on GitHub, when it runs and how its parts fit together: the workflows in `.github/workflows/` and the scripts in `.github/scripts/`. How the two agents they start are set up, with the prompts and config in `.github/claude/` and `.github/opencode/`, is in the [Harness Guide](harness-guide.md). Most workflows carry a header comment that says why they are written the way they are; this guide shows how they relate. The app's deploys are not here: Vercel builds it from the repository, see the [Deployment Guide](deployment-guide.md).

## Overview

| Workflow | Runs on | Purpose | Uses |
| --- | --- | --- | --- |
| **Pull request checks** | | | |
| [verification-checks.yml](../../.github/workflows/verification-checks.yml) | A PR opened, updated or reopened; by hand (`workflow_dispatch`) on any branch | The Definition of Done's automated checks, in three jobs that run side by side | `npm run` scripts, `checks/` |
| [pr-title.yml](../../.github/workflows/pr-title.yml) | A PR opened, reopened, updated or its title edited | The PR title follows Conventional Commits | `checks/checkPrTitle.ts` |
| **Scheduled updates** | | | |
| [update-dependencies.yml](../../.github/workflows/update-dependencies.yml) | Weekly, on Sunday; by hand | Minor and patch npm updates, except OpenSpec's, after a release-age cooldown, and removal of overrides nothing needs; fails on a Dependabot alert left open | `check-overrides.mjs`, `open-update-pr.sh`, `check-stale-alerts.mjs` |
| [update-openspec.yml](../../.github/workflows/update-openspec.yml) | Weekly, on Saturday; by hand | Moves `@fission-ai/openspec` to the newest release that is at least 7 days old and refreshes its skills | `open-update-pr.sh` |
| [update-skills.yml](../../.github/workflows/update-skills.yml) | Weekly, on Saturday; by hand | Updates the agent skills in `skills-lock.json` from their upstream repositories and scans them for malicious instructions and code | [`npm run skills:scan`](dependencies-guide.md#skill-scanner), `open-update-pr.sh` |
| [dependabot.yml](../../.github/dependabot.yml) | Weekly, on Saturday, for the GitHub Actions, the dev container and the skill scanner's base image; a security alert on an npm package or a package of the skill scanner | Updates the GitHub Actions the workflows pin to a commit, the dev container's base image and features, and the [skill scanner](dependencies-guide.md#skill-scanner)'s base image, and opens only security updates for npm and the scanner's packages | npm version updates are `update-dependencies.yml`'s and, for OpenSpec, `update-openspec.yml`'s; a failed security update is caught as [Stale Dependabot alerts](#stale-dependabot-alerts) says |
| **Migrations** | | | |
| [preview-migrations.yml](../../.github/workflows/preview-migrations.yml) | The verification checks passed on a PR | Applies the PR's new migrations to the Preview database, and reports the commit status `Preview migration` | `take-migrations.sh`, `apply-migrations.mjs` |
| [production-migrations.yml](../../.github/workflows/production-migrations.yml) | A push to `main` | Applies the new migrations to the Production database, before Vercel releases the frontend | `apply-migrations.mjs` |
| **Agents** | | | |
| [opencode-review.yml](../../.github/workflows/opencode-review.yml) | A PR opened, updated, reopened or marked ready for review | A read-only AI review, posted as one review comment | `.github/opencode/`, `extract-review.mjs`, `post-review.sh` |
| [claude-code-implement.yml](../../.github/workflows/claude-code-implement.yml) | `ready-for-agent` added to an issue | Starts a Claude Code cloud session that implements the issue | `.github/claude/implement-prompt.md` |

## What runs on a pull request

```mermaid
flowchart LR
    PR["Pull request<br/>opened or updated"] --> VC["verification-checks.yml"]
    PR --> PT["pr-title.yml"]
    PR --> OR["opencode-review.yml"]

    VC --> J1["conventions<br/>branch and commit names"]
    VC --> J2["checks<br/>build, typecheck, lint, format,<br/>workflow lint, specs, docs, harness,<br/>design, licenses, migrations,<br/>unit tests"]
    VC --> J3["integration-e2e<br/>local Supabase, integration<br/>and Playwright tests"]

    PT --> T1["PR title<br/>checks/checkPrTitle.ts"]

    OR --> O1["review job, then post job<br/>skipped for drafts, forks and Dependabot"]

    VC -- "all passed" --> PM["preview-migrations.yml<br/>only when the PR changes a migration"]
```

- A new push cancels the PR's earlier run of the same workflow (`cancel-in-progress`), so only the newest commit's results count. `preview-migrations.yml` is the exception, as [Migrations](#migrations) says.
- `pr-title.yml` is separate from the verification checks so that editing a title re-runs only that check.
- The PRs the update workflows open get the same checks as any PR.
- `opencode-review.yml` only comments. It never approves or requests changes.
- Which checks `main` requires is read as the [Issue Tracker Guide](issue-tracker-guide.md#commands) says.

## CI and `npm run verify`

`npm run verify` is the automated phase of the Definition of Done (`AGENTS.md`). It is `checks/verify.ts`, which runs the checks one after the other, keeps going after a failure, prints an `OK` or `NOK` line per check and exits non-zero when any failed. [`checks/verifyChecks.ts`](../../checks/verifyChecks.ts) lists the checks and says what each one checks. Without Docker, `lint:workflows`, `test:integration` and `test:e2e` fail and every other check still runs.

`verification-checks.yml` does not run that script. It keeps the checks as separate steps in three jobs, for these reasons:

- **Parallel runs**: the jobs run side by side, so the run lasts as long as the slowest job, not the sum of all.
- **Readable failures**: a PR's checks name the job and step that failed, and the Playwright report is uploaded next to the E2E step.
- **Setup that differs**: the `conventions` job needs only Node and git, with the PR's branch name in `BRANCH`, and the integration and E2E job starts local Supabase and installs the Playwright browser, which `lint:workflows` (zizmor, through Docker) and the other checks don't need.

Two lists of the same commands can drift, so `checks/verifyChecks.unit.test.ts` fails when they differ: every script `npm run verify` runs must also be a step of `verification-checks.yml` that runs exactly `npm run <script>`, and every such step must be in `npm run verify`. Order doesn't matter to that test, because the jobs run in parallel; inside a job, `build` still runs before `typecheck`, which needs the route tree it generates. When you add a check, add it to `verifyChecks.ts` and to a job in the workflow in the same change. `pr-title.yml` isn't in `npm run verify`: the PR title exists only on GitHub. The `update-*` workflows run no verification command, and the PRs they open get the verification checks like any PR.

## Pin actions and pass untrusted values safely

Pin each workflow action to a commit, pass untrusted values to `run:` scripts through `env:`, and check out without persisting credentials. `npm run lint:workflows` (zizmor, needs Docker) fails on a workflow that doesn't.

## Third-party code never shares a job with a write token

A workflow that runs code it doesn't control, and then pushes, opens a PR or posts a review, splits the work in two jobs. `npm run lint:workflows` enforces the split with `checks/checkWorkflowSplit.ts`: it fails, naming the workflow, job and step, when a job that holds a write permission (a `write` scope, `write-all`, or permissions left unset) runs `npm`, `npx`, `pnpm`, `yarn`, `bun`, `pip` or another package manager the check lists in `checks/workflowSplit.ts`, a `node_modules` binary or a package.json script through `node --run`, uses an action other than `actions/checkout` and `actions/download-artifact`, or calls a reusable workflow, whose steps the check doesn't read. It reads each `run:` script as text, so it doesn't see third-party code a repository script runs or a command outside its list fetches, such as `apt-get install`, `curl | sh` or `docker run`: the check guards against accidents, not against a change that hides the code, so review each workflow change for the rest:

- **The first job** runs the third-party code (npm, the skills CLI, OpenSpec, OpenCode and the model behind it) with a read-only token and no persisted credentials. It hands over its result as a short-lived artifact.
- **The second job** has the write permission. It downloads the artifact, runs no third-party code, and treats the artifact as untrusted: it validates names and paths before it uses them. Its scripts are the repository's own, from the default branch: `opencode-review.yml`'s `post` job checks `post-review.sh` out there, not at the PR's merge commit, which guards against a PR that changes the script alone. A `pull_request` run still uses the PR's own workflow file, so a change under `.github/workflows/` needs review, and the comment in that job says what the split means for a change to the review format.

The scripts in `.github/scripts/` that run there are `open-update-pr.sh` and `post-review.sh`. `claude-code-implement.yml` needs no split: its one job checks out nothing and runs only `gh`, `jq` and `curl`.

## Scheduled updates

The three `update-*` workflows share one shape, and `open-update-pr.sh` is the same script in each.

```mermaid
flowchart TB
    T["Schedule or manual run"] --> U

    subgraph U["update job: contents read, third-party code runs here"]
        direction TB
        U1["Checkout and set up Node"] --> U2["The workflow's own update step"]
        U2 --> U3["Package the update:<br/>git diff --cached --binary"]
        U3 --> U4{"Anything<br/>changed?"}
    end

    U4 -- "no" --> S["Run summary says it is up to date<br/>and the run ends"]
    U4 -- "yes" --> A[("artifact update-patch, short-lived<br/>update.patch, and findings.txt<br/>from update-skills")]

    A --> P

    subgraph P["open-pr job: contents and pull-requests write, no third-party code"]
        direction TB
        P1["Download the artifact"] --> P2["open-update-pr.sh"]
        P2 --> P3["Check the branch name and the findings,<br/>then whether the branch exists"]
        P3 --> P4["git apply, then check every path<br/>against ALLOWED_PATHS"]
        P4 --> P5["Commit, push without force,<br/>gh pr create, as an assigned<br/>draft when there are findings"]
    end

    P5 --> PR["Pull request, with the<br/>verification checks"]
```

What differs per workflow:

| Workflow | Update step |
| --- | --- |
| `update-dependencies` | `ncu` for minor and patch versions after a release-age cooldown and within the peer ranges of the installed packages, `npm install --ignore-scripts`, then `check-overrides.mjs --fix`. `ncu` leaves `@fission-ai/openspec` to `update-openspec`, which updates it together with its skills |
| `update-openspec` | Finds the newest OpenSpec release that is at least 7 days old, bumps the dependency when that is newer (`npm install`), runs `openspec update` |
| `update-skills` | `skills update --project --yes`. After the update is packaged, `npm run skills:scan` scans the skills, and a finding that fails it makes the PR a [draft](dependencies-guide.md#skill-scanner) |

Each workflow's `open-pr` job passes `open-update-pr.sh` its branch name and the paths its patch may change (`BRANCH`, `ALLOWED_PATHS`). `update-skills` also passes the scan's findings (`FINDINGS`), which the script checks line by line, since the update job is untrusted.

`open-update-pr.sh` refuses to touch a branch that already exists. When it has a PR, both are left as they are and the run succeeds. When it has none, an earlier run failed after its push, so this run fails until a human opens a PR for the branch or deletes it.

`update-dependencies.yml` also writes a run summary that lists the updates it skipped (major versions, releases still in the cooldown, updates a peer range holds back and a pending OpenSpec release) and each override it removed with its reason. Read it before merging the PR. The [Dependencies Guide](dependencies-guide.md) covers how a dependency's install script is approved.

### Stale Dependabot alerts

A security update Dependabot can't make opens no PR, and shows its error only on the alert in the Security tab. So `update-dependencies.yml` has a third job, `stale-alerts`, beside the other two: with read-only access, it runs `check-stale-alerts.mjs` on the open Dependabot alerts, and fails the run, naming each alert, when one has been open over 3 days, whether or not it has a PR. GitHub then emails the failed run to whoever last changed the workflow's schedule, when their Actions notifications are on, so check which job failed. The job runs weekly, so an alert is reported 3 to 10 days after it opens. The run's log names each alert by its number and link only, because Actions logs are public and the link opens only for maintainers. Open each alert it names: its page shows why no PR came, or links the PR still waiting to merge. An alert with no patched version, or whose risk is accepted, fails every run until it is dismissed in the Security tab with its reason.

## Migrations

How a migration is released, the setup and what to do on a failure are in the [Deployment Guide](deployment-guide.md#releasing-a-database-change). What protects the two databases:

- **The connection string** is a secret of the environments `supabase-preview` and `supabase-production`, which only `main` may use.
- **`preview-migrations.yml` runs from `main`**, through `workflow_run`, whatever the PR changes in it. The job that holds the secret takes only the migration files from the PR. So a change to this workflow or its scripts takes effect once merged, and can't be tried on its own PR.
- **The logs are public**, and an error of the Supabase CLI can hold a row's values, so `apply-migrations.mjs` prints only migration names and the Postgres error code.
- **Runs against one database wait for each other**, and none is cancelled halfway. GitHub keeps only the newest waiting run: a PR whose waiting run was dropped shows the status as an error until you re-run all its jobs.

## Agents

`claude-code-implement.yml` starts a Claude Code cloud session for an issue: how the session is started, set up and run is in the [Harness Guide](harness-guide.md#ready-for-agent-cloud-sessions).

`opencode-review.yml` reviews a PR with OpenCode: its steps, what the agent may read, how its API key is protected and its settings are in the [Harness Guide](harness-guide.md#opencode-review).

## Scripts

| File | Called by | Job | Does | Unit test |
| --- | --- | --- | --- | --- |
| [apply-migrations.mjs](../../.github/scripts/apply-migrations.mjs) | `preview-migrations.yml`, `production-migrations.yml` | `migrate` | Compares the migration files with the database's history, stops when they don't fit (in Production, an edited migration only warns), and applies the new ones | [apply-migrations.unit.test.ts](../../.github/scripts/apply-migrations.unit.test.ts) |
| [migration-files.ts](../../.github/scripts/migration-files.ts) | `apply-migrations.mjs` and `npm run migrations:check`, which import it | | Says what a migration's file name is, and when two texts of one are the same SQL | [apply-migrations.unit.test.ts](../../.github/scripts/apply-migrations.unit.test.ts), [migrations.unit.test.ts](../../checks/migrations.unit.test.ts) |
| [take-migrations.sh](../../.github/scripts/take-migrations.sh) | `preview-migrations.yml` | `migrate` | Replaces the checkout's migrations with those of the PR's commit | [take-migrations.unit.test.ts](../../.github/scripts/take-migrations.unit.test.ts) |
| [open-update-pr.sh](../../.github/scripts/open-update-pr.sh) | The three `update-*` workflows | `open-pr` | Applies the update's patch on a new branch, pushes it and opens the PR, as a draft when the skill scan failed | [open-update-pr.unit.test.ts](../../.github/scripts/open-update-pr.unit.test.ts) |
| [check-overrides.mjs](../../.github/scripts/check-overrides.mjs) | `update-dependencies.yml` | `update` | Reports which `overrides` in `package.json` are still needed, and with `--fix` removes the rest | [check-overrides.unit.test.ts](../../.github/scripts/check-overrides.unit.test.ts) |
| [check-stale-alerts.mjs](../../.github/scripts/check-stale-alerts.mjs) | `update-dependencies.yml` | `stale-alerts` | Fails when an open Dependabot alert is older than `--days`, naming each one | [check-stale-alerts.unit.test.ts](../../.github/scripts/check-stale-alerts.unit.test.ts) |
| [extract-review.mjs](../../.github/scripts/extract-review.mjs) | `opencode-review.yml` | `review` | Turns the agent's events into the review object | [extract-review.unit.test.ts](../../.github/scripts/extract-review.unit.test.ts) |
| [post-review.sh](../../.github/scripts/post-review.sh) | `opencode-review.yml` | `post` | Posts the review on the PR | [post-review.unit.test.ts](../../.github/scripts/post-review.unit.test.ts) |

Each script's header comment lists its inputs.
