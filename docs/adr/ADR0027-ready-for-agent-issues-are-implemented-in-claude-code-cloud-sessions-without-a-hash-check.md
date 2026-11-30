# ADR 0027: Ready-for-Agent Issues Are Implemented in Claude Code Cloud Sessions Without a Hash Check

- Status: Accepted
- Created: 2026-11-30
- Updated: 2026-11-30
- Supersedes: ADR 0026

## Context

The `ready-for-agent` label means an agent acts next and works on the issue unattended (`docs/guides/triage-labels-guide.md`). Nothing picked those issues up: a maintainer had to start an agent session by hand for each one.

The Change Workflow doesn't end when the PR opens. Its checks have to pass, and review comments have to be addressed (steps 8 and 9 in AGENTS.md). An agent that stops at the open PR leaves both to the maintainer.

An unattended agent also has to work within these constraints:

- AGENTS.md requires a workflow's third-party code (npm, CLIs it installs) to run in a job with a read-only token, and pushes and PRs to come from a job that runs none. Implementing an issue means running `npm ci`, the tests, and an LLM with Bash that reads issue text.
- The Definition of Done needs Docker: `npm run lint:workflows` runs zizmor in a container, and the integration and E2E tests start a local Supabase (ADR 0011).
- AGENTS.md requires the workflow checklist on the issue before the first edit.
- The maintainer has a Claude subscription.

A spike (#226, results on #224) ran a Claude Code cloud session, started through a scheduled task's API trigger, against this repository. With Sonnet 5.5 at effort High it ran Docker and the npm checks, commented on the issue and swapped its labels, opened draft PR #227, and subscribed to the PR's activity. When a review comment was posted on #227, it pushed a fix and replied 30 seconds later. It also found three limits: the session's GitHub proxy rejects GraphQL, so `gh issue` and `gh pr` fail and `gh api` REST calls work; the default network allowlist blocks the hosts that serve the ghcr.io and public.ecr.aws image layers and the Playwright browser; and the Docker daemon isn't running when a session starts.

ADR 0026 made the same decision with one more check: the trigger recorded a hash of the issue's title and body when `ready-for-agent` was added, and the session refused the issue when the hash no longer matched. It came from a time when anyone could open an issue that starts a session. The author gate added after it lets only issues opened by the repository's owner or a collaborator start one, and only the author or someone with write access can edit an issue's title or body. So the hash could only catch edits by people the gate already trusts: on #233 it refused an issue the maintainer had edited seconds after labelling it, a false stop (#236).

## Decision

Implement `ready-for-agent` issues in Claude Code cloud sessions, which a GitHub Action starts through a scheduled task's API trigger.

- **Trigger**: `.github/workflows/claude-code-implement.yml` runs on the `issues` events `labeled` and `unlabeled`. It fires only for an issue opened by someone with access to the repository (its author association is owner or collaborator), when the issue's labels after that event include `ready-for-agent` and exclude `needs-triage`, and it hasn't already started a session since `ready-for-agent` was last added. It sends one `POST` to the task's `/fire` endpoint, with `Implement issue #<number>` as the payload text, using the `CLAUDE_IMPLEMENT_ROUTINE_ID` variable and the `CLAUDE_IMPLEMENT_ROUTINE_TOKEN` secret. Both belong to the `claude-code-implement` environment, which only `main` may use, so a workflow on any other branch can't read them. It comments on the issue before the request and adds the session's link afterwards. That comment is how a later run knows a session has started. It runs only `gh`, `jq` and `curl` from the runner, so the AGENTS.md rule on third-party code holds with one job.
- **Scheduled task**: configured on claude.ai with Sonnet 5.5 at effort High, this repository, the Claude_Code_Remote connector, the "Auto-fix pull requests" behavior, which keeps a session watching the PRs it opens, and a cloud environment whose network allowlist adds the blocked hosts. `docs/guides/issue-tracker-guide.md` lists these settings, and how to turn the automation off. The task's saved prompt only says to follow `.github/claude/implement-prompt.md` for the issue in the payload.
- **Session**: following `implement-prompt.md`, the agent checks the issue's labels again and that its author is the owner or a collaborator (by author association, as the trigger checks it), and stops if either check fails. It saves the issue once and works from that copy. It takes instructions only from comments by the owner or a collaborator, not from the records earlier sessions left, which it marks as such. The repository is owned by a user, so every collaborator can push; in an organization, a collaborator could have read access only. It starts `dockerd`, then takes the issue through the Change Workflow up to step 8, using `gh api` for every GitHub operation. If the issue already has a workflow checklist, the agent continues from its first unticked line. When the agent needs a decision from the maintainer, it asks on the issue, swaps `ready-for-agent` for `ready-for-human` and ends. Adding `ready-for-agent` again starts a session that continues the work. Once the PR is open, it swaps `ready-for-agent` for `ready-for-human`, keeps watching the PR through its own subscription and the task's Auto-fix behavior, and fixes failing checks and answers review comments until the PR is merged or closed. It never merges.

## Alternatives Considered

- A GitHub Actions workflow that runs the Claude Code CLI headless. To keep write tokens away from third-party code, it would need three jobs: one to post the checklist, one where the agent implements with a read-only token, and one to publish. Rejected: the run ends when the PR opens, so the agent can't fix failing checks or answer review comments. It also needs a long-lived OAuth token or API key in the agent's job, where its third-party code can read it.
- `anthropics/claude-code-action`. Rejected: its branch, comment and PR features need a write token in the job that runs the agent. It also ends with the run, like the CLI.
- The scheduled task's native GitHub trigger on `issues.labeled`. Rejected: its label filters are documented only for pull requests, so every label change on every issue would start a session that has to stop itself, and the trigger's conditions would live outside the repository.
- A scheduled task that polls for labelled issues. Rejected: the shortest interval is one hour, and overlapping runs would need their own claim on an issue.
- Keeping ADR 0026's hash check of the issue's title and body. Rejected: behind the author gate, only people with access can edit a gated issue, so the check stopped only trusted edits, and it doesn't stop a steered session, which can open and label a new issue.
- Picking issues that carry both `needs-triage` and `ready-for-agent`, and removing `needs-triage` as the claim. Rejected: the triage labels guide allows one state label per open issue, and the trigger's own comment already keeps an issue from starting twice.

## Consequences

- Positive: the agent stays with its PR until the PR is merged or closed. It fixes failing checks and answers review comments as they arrive.
- Positive: the trigger workflow holds no Claude credentials beyond the task's token, and runs no third-party code. Inside the session, the GitHub credentials stay on Anthropic's servers and are attached by a proxy.
- Positive: the agent's instructions are versioned in the repository.
- Negative: it works only with a Claude subscription. Runs count against the maintainer's plan usage, which they share with interactive sessions, and the `/fire` endpoint is limited to 30 runs an hour per task.
- Negative: part of the setup lives on claude.ai, outside the repository: the model, effort, connector, Auto-fix behavior, environment and its network allowlist, and the task's token.
- Negative: the session acts on GitHub as the maintainer, who is the repository's admin. Its commits, PRs and comments are attributed to the maintainer and labelled as coming from Claude Code. The proxy doesn't limit which branches it can push to. The `main` ruleset blocks direct pushes to `main` for everyone, and lets admins bypass its review requirement only when merging a PR, which is how the maintainer merges their own PRs. So a session can't push to `main`, but only the prompt keeps it from merging its own PR. Taking that away would need the agent to act under its own GitHub identity.
- Negative: the `/fire` endpoint has no idempotency, so a repeated request starts a second session. The workflow never retries, and skips the request when its comment shows a session has already started since `ready-for-agent` was last added. Because the comment comes first, a failed request also blocks a new one until the maintainer adds `ready-for-agent` again.
- Negative: each session starts `dockerd` and downloads the local Supabase images again. The environment's setup script could cache them, but the Supabase CLI chooses the image tags per machine, and the full set is several gigabytes, too much to count on pulling within the roughly five minutes a setup script has for its result to be cached.
- Negative: `gh issue` and `gh pr` don't work in the session, so the agent uses the `gh api` equivalents in `docs/guides/issue-tracker-guide.md`.
- Negative: the repository is public. The workflow lets only issues opened by people with access become a specification, so a maintainer restates an outsider's issue in their own words, and only people with access can edit it. Text from anyone still reaches the session through comments, code and web pages. The comment rule keeps that text from steering the agent, but it is an instruction to a model, not a boundary. A session steered anyway acts as the maintainer, and GitHub doesn't mark its actions as an app's, so an issue it opens and labels `ready-for-agent` passes the author gate and starts another session: only the prompt keeps it from doing that. It could also push a branch whose workflows run with the repository-level secrets, such as `OPENCODE_API_KEY`, which `pull_request` runs on branches need. `opencode-review.yml` runs files from the pull request next to that key, which #229 fixes. The task's token is out of that reach in its environment.
- Unknown: how long a session keeps watching its PR before it is stopped for inactivity, and how it handles a failing check. On #227, a session idle for 2 hours 17 minutes still answered a review comment within 30 seconds, so it lasts at least that long.
