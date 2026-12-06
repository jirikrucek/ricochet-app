# GitHub Automation Guide

What runs on GitHub, when it runs and how its parts fit together: the workflows in `.github/workflows/`, the scripts in `.github/scripts/`, and the prompts and config of the two agents in `.github/claude/` and `.github/opencode/`. Most workflows carry a header comment that says why they are written the way they are; this guide shows how they relate. Deploys are not here: Vercel builds the app from the repository, see the [Deployment Guide](deployment-guide.md).

## Overview

| Workflow                                                   | Runs on                                                                                   | Purpose                                                                          | Uses                                                                  |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Pull request checks**                                    |                                                                                           |                                                                                  |                                                                       |
| [verification-checks.yml](../../.github/workflows/verification-checks.yml) | A PR opened, updated or reopened; by hand (`workflow_dispatch`) on any branch | The Definition of Done's automated checks, in three jobs that run side by side   | `npm run` scripts, `checks/`                                          |
| [pr-title.yml](../../.github/workflows/pr-title.yml)       | A PR opened, reopened, updated or its title edited                                        | The PR title follows Conventional Commits                                        | `checks/checkPrTitle.ts`                                              |
| **Scheduled updates**                                      |                                                                                           |                                                                                  |                                                                       |
| [update-dependencies.yml](../../.github/workflows/update-dependencies.yml) | Sundays 03:43 UTC; by hand                                      | Minor and patch npm updates, after a 7-day cooldown, and removal of overrides nothing needs | `check-overrides.mjs`, `open-update-pr.sh`                  |
| [update-openspec.yml](../../.github/workflows/update-openspec.yml) | Saturdays 03:17 UTC; by hand                                                      | Moves `@fission-ai/openspec` to a new release and refreshes its skills           | `open-update-pr.sh`                                                   |
| [update-skills.yml](../../.github/workflows/update-skills.yml) | Saturdays 04:29 UTC; by hand                                                          | Updates the agent skills in `skills-lock.json` from their upstream repositories  | `open-update-pr.sh`                                                   |
| [dependabot.yml](../../.github/dependabot.yml)             | Saturdays 05:13 UTC                                                                       | Updates the GitHub Actions the workflows pin to a commit, and nothing else       | npm dependencies are `update-dependencies.yml`'s                      |
| **Agents**                                                 |                                                                                           |                                                                                  |                                                                       |
| [opencode-review.yml](../../.github/workflows/opencode-review.yml) | A PR opened, updated, reopened or marked ready for review                         | A read-only AI review, posted as one review comment                              | `.github/opencode/`, `extract-review.mjs`, `post-review.sh`           |
| [claude-code-implement.yml](../../.github/workflows/claude-code-implement.yml) | `ready-for-agent` added to an issue                                   | Starts a Claude Code cloud session that implements the issue                     | `.github/claude/implement-prompt.md`                                  |

## What runs on a pull request

```mermaid
flowchart LR
    PR["Pull request<br/>opened or updated"] --> VC["verification-checks.yml"]
    PR --> PT["pr-title.yml"]
    PR --> OR["opencode-review.yml"]

    VC --> J1["conventions<br/>branch and commit names"]
    VC --> J2["checks<br/>build, typecheck, lint, format,<br/>workflow lint, specs, docs, design,<br/>unit tests"]
    VC --> J3["integration-e2e<br/>local Supabase, integration<br/>and Playwright tests"]

    PT --> T1["PR title<br/>checks/checkPrTitle.ts"]

    OR --> O1["review job, then post job<br/>skipped for drafts, forks and Dependabot"]
```

- A new push cancels the PR's earlier run of the same workflow (`cancel-in-progress`), so only the newest commit's results count.
- `pr-title.yml` is separate from the verification checks so that editing a title re-runs only that check.
- The PRs the update workflows open get the same checks as any PR.
- `opencode-review.yml` only comments. It never approves or requests changes.
- Which checks `main` requires is read as the [Issue Tracker Guide](issue-tracker-guide.md#commands) says.

## Third-party code never shares a job with a write token

A workflow that runs code it doesn't control, and then pushes, opens a PR or posts a review, splits the work in two jobs, as the [rules in AGENTS.md](../../AGENTS.md#rules) require:

- **The first job** runs the third-party code (npm, the skills CLI, OpenSpec, OpenCode and the model behind it) with a read-only token and no persisted credentials. It hands over its result as an artifact that lives one day.
- **The second job** has the write permission. It downloads the artifact, runs no third-party code, and treats the artifact as untrusted: it validates names and paths before it uses them. Its scripts are the repository's own, from the default branch: `opencode-review.yml`'s `post` job checks `post-review.sh` out there, not at the PR's merge commit, which guards against a PR that changes the script alone. A `pull_request` run still uses the PR's own workflow file, so a change under `.github/workflows/` needs review, and the comment in that job says what the split means for a change to the review format.

The scripts in `.github/scripts/` that run there are `open-update-pr.sh` and `post-review.sh`. `claude-code-implement.yml` needs no split: its one job checks out nothing and runs only `gh`, `jq` and `curl`.

`npm run lint:workflows` (zizmor, needs Docker) checks the pinned actions and the untrusted values in `run:` steps.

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
    U4 -- "yes" --> A[("artifact update-patch<br/>update.patch, kept 1 day")]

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

| Workflow              | Update step                                                                                                                     | Branch                              | `ALLOWED_PATHS`                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| `update-dependencies` | `ncu` for minor and patch versions with a 7-day cooldown, `npm install --ignore-scripts`, then `check-overrides.mjs --fix`     | `chore/update-dependencies-<date>`  | `package.json`, `package-lock.json`                              |
| `update-openspec`     | Reads the latest OpenSpec release, bumps the dependency when it is newer, runs `openspec update`                                | `chore/update-openspec-<version>`   | `.agents/skills/`, `.claude/skills/`, `package.json`, `package-lock.json` |
| `update-skills`       | `skills update --project --yes`                                                                                                 | `chore/update-skills-<date>`        | `.agents/skills/`, `.claude/skills/`, `skills-lock.json`         |

`open-update-pr.sh` refuses to touch a branch that already exists. When it has a PR, both are left as they are and the run succeeds. When it has none, an earlier run failed after its push, so this run fails until a human opens a PR for the branch or deletes it.

`update-dependencies.yml` also writes a run summary that lists the updates it skipped (major versions and releases under 7 days old) and each override it removed with its reason. Read it before merging the PR. The [Dependencies Guide](dependencies-guide.md) covers how a dependency's install script is approved.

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
    W->>I: Read its comments, stop when one with the marker is newer than the label
    W->>I: Comment "Starting a cloud session"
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

| File                                                                  | Called by                              | Job       | Does                                                                                       | Unit test                                                                         |
| --------------------------------------------------------------------- | -------------------------------------- | --------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| [open-update-pr.sh](../../.github/scripts/open-update-pr.sh)         | The three `update-*` workflows         | `open-pr` | Applies the update's patch on a new branch, pushes it and opens the PR                     |                                                                                   |
| [check-overrides.mjs](../../.github/scripts/check-overrides.mjs)     | `update-dependencies.yml`              | `update`  | Reports which `overrides` in `package.json` are still needed, and with `--fix` removes the rest | [check-overrides.unit.test.ts](../../.github/scripts/check-overrides.unit.test.ts) |
| [extract-review.mjs](../../.github/scripts/extract-review.mjs)       | `opencode-review.yml`                  | `review`  | Turns the agent's events into the review object                                            | [extract-review.unit.test.ts](../../.github/scripts/extract-review.unit.test.ts)   |
| [post-review.sh](../../.github/scripts/post-review.sh)               | `opencode-review.yml`                  | `post`    | Posts the review on the PR                                                                 |                                                                                   |

Each script's header comment lists its inputs.
