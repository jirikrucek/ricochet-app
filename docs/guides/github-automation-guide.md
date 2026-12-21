# GitHub Automation Guide

What runs on GitHub, when it runs and how its parts fit together: the workflows in `.github/workflows/`, the scripts in `.github/scripts/`, and the prompts and config of the two agents in `.github/claude/` and `.github/opencode/`. Most workflows carry a header comment that says why they are written the way they are; this guide shows how they relate. Deploys are not here: Vercel builds the app from the repository, see the [Deployment Guide](deployment-guide.md).

## Overview

| Workflow | Runs on | Purpose | Uses |
| --- | --- | --- | --- |
| **Pull request checks** | | | |
| [verification-checks.yml](../../.github/workflows/verification-checks.yml) | A PR opened, updated or reopened; by hand (`workflow_dispatch`) on any branch | The Definition of Done's automated checks, in three jobs that run side by side | `npm run` scripts, `checks/` |
| [pr-title.yml](../../.github/workflows/pr-title.yml) | A PR opened, reopened, updated or its title edited | The PR title follows Conventional Commits | `checks/checkPrTitle.ts` |
| **Scheduled updates** | | | |
| [update-dependencies.yml](../../.github/workflows/update-dependencies.yml) | Weekly, on Sunday; by hand | Minor and patch npm updates, after a release-age cooldown, and removal of overrides nothing needs; fails on a Dependabot alert left open | `check-overrides.mjs`, `open-update-pr.sh`, `check-stale-alerts.mjs` |
| [update-openspec.yml](../../.github/workflows/update-openspec.yml) | Weekly, on Saturday; by hand | Moves `@fission-ai/openspec` to a release that is at least 7 days old and refreshes its skills | `open-update-pr.sh` |
| [update-skills.yml](../../.github/workflows/update-skills.yml) | Weekly, on Saturday; by hand | Updates the agent skills in `skills-lock.json` from their upstream repositories | `open-update-pr.sh` |
| [dependabot.yml](../../.github/dependabot.yml) | Weekly, on Saturday, for the GitHub Actions; a security alert on an npm package | Updates the GitHub Actions the workflows pin to a commit, and opens npm security updates only | npm version updates are `update-dependencies.yml`'s; a failed security update is caught as [Stale Dependabot alerts](#stale-dependabot-alerts) says |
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
    VC --> J2["checks<br/>build, typecheck, lint, format,<br/>workflow lint, specs, docs, harness,<br/>design, licenses, unit tests"]
    VC --> J3["integration-e2e<br/>local Supabase, integration<br/>and Playwright tests"]

    PT --> T1["PR title<br/>checks/checkPrTitle.ts"]

    OR --> O1["review job, then post job<br/>skipped for drafts, forks and Dependabot"]
```

- A new push cancels the PR's earlier run of the same workflow (`cancel-in-progress`), so only the newest commit's results count.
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
    U4 -- "yes" --> A[("artifact update-patch<br/>update.patch, short-lived")]

    A --> P

    subgraph P["open-pr job: contents and pull-requests write, no third-party code"]
        direction TB
        P1["Download the patch"] --> P2["open-update-pr.sh"]
        P2 --> P3["Check the branch name,<br/>then whether the branch exists"]
        P3 --> P4["git apply, then check every path<br/>against ALLOWED_PATHS"]
        P4 --> P5["Commit, push without force,<br/>gh pr create"]
    end

    P5 --> PR["Pull request, with the<br/>verification checks"]
```

What differs per workflow:

| Workflow | Update step |
| --- | --- |
| `update-dependencies` | `ncu` for minor and patch versions after a release-age cooldown and within the peer ranges of the installed packages, `npm install --ignore-scripts`, then `check-overrides.mjs --fix` |
| `update-openspec` | Reads the latest OpenSpec release, bumps the dependency when it is newer and at least 7 days old (`npm install --min-release-age=7`), runs `openspec update` |
| `update-skills` | `skills update --project --yes` |

Each workflow's `open-pr` job passes `open-update-pr.sh` its branch name and the paths its patch may change (`BRANCH`, `ALLOWED_PATHS`).

`open-update-pr.sh` refuses to touch a branch that already exists. When it has a PR, both are left as they are and the run succeeds. When it has none, an earlier run failed after its push, so this run fails until a human opens a PR for the branch or deletes it.

`update-dependencies.yml` also writes a run summary that lists the updates it skipped (major versions, releases still in the cooldown and updates a peer range holds back) and each override it removed with its reason. Read it before merging the PR. The [Dependencies Guide](dependencies-guide.md) covers how a dependency's install script is approved.

### Stale Dependabot alerts

A security update Dependabot can't make opens no PR, and shows its error only on the alert in the Security tab. So `update-dependencies.yml` has a third job, `stale-alerts`, beside the other two: with read-only access, it runs `check-stale-alerts.mjs` on the open Dependabot alerts, and fails the run, naming each alert, when one has been open over 3 days, whether or not it has a PR. GitHub then emails the failed run to whoever last changed the workflow's schedule, when their Actions notifications are on, so check which job failed. The job runs weekly, so an alert is reported 3 to 10 days after it opens. The run's log names each alert by its number and link only, because Actions logs are public and the link opens only for maintainers. Open each alert it names: its page shows why no PR came, or links the PR still waiting to merge. An alert with no patched version, or whose risk is accepted, fails every run until it is dismissed in the Security tab with its reason.

## Agents

### OpenCode review

```mermaid
sequenceDiagram
    autonumber
    participant GH as GitHub
    participant R as review job (contents read)
    participant X as extract-review.mjs
    participant A as Artifact opencode-review
    participant P as post job (pull-requests write)
    participant S as post-review.sh

    GH->>R: PR opened, updated or ready for review
    R->>R: Check out the head commit, install OpenCode from its own lockfile
    R->>R: Delete symlinks, write pr.diff
    R->>R: opencode run with review-agent.json and review-prompt.md
    R->>X: events.jsonl
    X->>R: review.json
    R->>R: Fail when review.json contains the API key
    R->>A: review.json and pr.diff
    A->>P: Download
    P->>S: Run
    S->>S: Validate the reply, keep comments on lines the diff shows
    S->>GH: One review, event COMMENT
```

- The agent is given read, glob and grep only, by `review-agent.json`. That file, the prompt, `extract-review.mjs`, the OpenCode lockfile and this workflow file all come from the PR's head commit, next to the `OPENCODE_API_KEY` secret. What keeps the key from outsiders is that only PRs from branches of this repository run the review, and those need write access ([#229](https://github.com/jirikrucek/ricochet-app/issues/229) records why running these files from the base commit was not planned).
- The review job deletes every symlink from the checkout before the agent runs, because the agent could follow one to the process environment, and it searches the reply for the key before uploading it. The search catches a verbatim copy only.
- The model comes from the `OPENCODE_MODEL` variable, with a default in the workflow.
- Set `DRY_RUN=true` to make `post-review.sh` print the review instead of posting it.

### Claude Code implements a ready-for-agent issue

```mermaid
sequenceDiagram
    autonumber
    actor M as Maintainer
    participant I as Issue
    participant W as claude-code-implement.yml (start job)
    participant T as Scheduled task on claude.ai
    participant C as Cloud session
    participant PR as Pull request

    M->>I: Add ready-for-agent
    I->>W: labeled event
    W->>W: Run only for an open issue by the owner or a collaborator
    W->>I: Resolve the label-add event and look for a claim with its ID
    W->>I: Claim the unclaimed event in a comment
    W->>T: POST to the fire endpoint, once
    T->>C: Start the session
    W->>I: Update the comment with the session link
    C->>I: Read the issue, check author and status
    C->>C: Follow implement-prompt.md and the Change Workflow
    C->>PR: Open the pull request
    C->>I: Swap ready-for-agent for ready-for-human
    C->>PR: Watch checks and reviews until merged or closed
```

The workflow does no more than start the session. What the session does, and every instruction it follows, is in [`.github/claude/implement-prompt.md`](../../.github/claude/implement-prompt.md). The ADR explains the two guards on the task's token, the issue's author and the `claude-code-implement` environment: keep both.

Why it is built this way, who can start a session, how to set it up, continue or stop one: [ADR 0029](../adr/ADR0029-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-started-by-the-label-alone.md), and the ADRs it builds on, [ADR 0026](../adr/ADR0026-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions.md), [ADR 0027](../adr/ADR0027-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-gated-by-issue-author.md) and [ADR 0028](../adr/ADR0028-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-that-read-the-live-issue.md), and the [Issue Tracker Guide's Ready-for-agent issues](issue-tracker-guide.md#ready-for-agent-issues).

## Scripts

| File | Called by | Job | Does | Unit test |
| --- | --- | --- | --- | --- |
| [open-update-pr.sh](../../.github/scripts/open-update-pr.sh) | The three `update-*` workflows | `open-pr` | Applies the update's patch on a new branch, pushes it and opens the PR | |
| [check-overrides.mjs](../../.github/scripts/check-overrides.mjs) | `update-dependencies.yml` | `update` | Reports which `overrides` in `package.json` are still needed, and with `--fix` removes the rest | [check-overrides.unit.test.ts](../../.github/scripts/check-overrides.unit.test.ts) |
| [check-stale-alerts.mjs](../../.github/scripts/check-stale-alerts.mjs) | `update-dependencies.yml` | `stale-alerts` | Fails when an open Dependabot alert is older than `--days`, naming each one | [check-stale-alerts.unit.test.ts](../../.github/scripts/check-stale-alerts.unit.test.ts) |
| [extract-review.mjs](../../.github/scripts/extract-review.mjs) | `opencode-review.yml` | `review` | Turns the agent's events into the review object | [extract-review.unit.test.ts](../../.github/scripts/extract-review.unit.test.ts) |
| [post-review.sh](../../.github/scripts/post-review.sh) | `opencode-review.yml` | `post` | Posts the review on the PR | [post-review.unit.test.ts](../../.github/scripts/post-review.unit.test.ts) |

Each script's header comment lists its inputs.
