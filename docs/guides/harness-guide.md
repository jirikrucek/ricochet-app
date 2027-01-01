# Harness Guide

How the agent harnesses (Claude Code, Codex and OpenCode) and T3 Code, an interface to them, are set up to run the repository's agents.

## Sub-agent models

A sub-agent runs on the session's model and thinking level unless its dispatch picks others. A skill names a **tier** for each sub-agent it dispatches and no model, so it reads the same in any harness. This section maps each tier to a model and a thinking level per harness.

### Tiers

| Tier | Work | Claude Code | Codex |
| --- | --- | --- | --- |
| `light` | short lookups: finding a fact, searching, extracting | `haiku`, `high` | `gpt-6-luna`, `high` |
| `standard` | bounded multi-turn work: checklist reviews, audits, doc validation, research | `sonnet`, `medium` | `gpt-6.2-sol`, `medium` |
| `session` | judgment-heavy work: the security lens and agent, design and architecture | the session's model and effort | the session's model and effort |

A model name is an alias where the harness takes one, such as Claude Code's `sonnet`, so a new version needs no edit here.

### Model order

Each harness orders its models, which the rules below use:

- **Claude Code**: `haiku` < `sonnet` < `opus` < `fable`
- **Codex**: `gpt-6-luna` < `gpt-6.2-sol` < `gpt-6.3-astra`

### Rules

1. **Cap**: when a tier's model is above the session's in the order, dispatch on the session's model and effort.
2. **Fall back** to the session's model and effort when the session's model is not in its harness's order, when the harness has no column in the table, or when a dispatch there can't choose a model.
3. **Escalate on failure**: dispatch a sub-agent that failed again one tier up, as far as `session`. It failed when it errored or its report lacks what its prompt asks for.

### Applying a tier

- **Claude Code**: pass the Agent tool's `model` and `effort` as the table gives them. `session` leaves both unset.
- **Codex**: spawn the custom agent named like the tier, defined in `.codex/agents/<tier>.toml`. `session` spawns no custom agent. Keep each file in step with the table.
  Codex was reported in July 2026 to ignore a requested model and run a sub-agent on the parent's, and was still unfixed in October ([community report](https://community.openai.com/t/codex-cli-can-no-longer-spawn-subagents-with-specific-models-or-reasoning/1386290)), so read the model a Codex sub-agent ran on in its rollout file under `~/.codex/sessions/` instead of assuming the table.

### Tier of a vendored skill's sub-agents

The repo-local skills that dispatch sub-agents, or give `assess-through-lenses` a lens table to dispatch them from, `assess-code-health`, `assess-production-readiness`, `audit-codebase` and `validate-docs`, name their own tiers. A vendored skill names none, because an update overwrites its edits ([Harness Standard](../standards/harness-standard.md#editing-skills)), so its sub-agents take the tier here:

| Skill | Sub-agent | Tier |
| --- | --- | --- |
| `research` | the background agent | `standard` |
| `grilling` | the fact lookup | `light` |
| `improve-codebase-architecture` | the codebase explorer | `session` |
| `codebase-design` | the design-it-twice agents | `session` |

## Codex setup

What the repository's hooks and rules need in Codex before they work. What each one does is in the [Hooks Guide](hooks-guide.md).

- **Trust**: Codex runs a project hook only after you trust it, and skips one you haven't without an error. Review and trust it with `/hooks` in the Codex CLI, once per change to the hook.
- **Rules and config**: Codex loads the rules in `.codex/rules/` and `.codex/config.toml` only once you trust the project. Test a command against a rules file with `codex execpolicy check --rules .codex/rules/merge-and-discard.rules -- <command>`, which prints `forbidden` for a command they block.
- **Worktrees**: in a git worktree, Codex reads `.codex/hooks.json` from the main checkout, not from the worktree. A change to that file takes effect in every worktree once the main checkout has it. Each hook's command finds its script from the session's folder, so each worktree runs its own copy of the script.

## Agent sandboxes

Claude Code and Codex each run their shell commands in a sandbox: the operating system limits which files a command and its child processes read and write, and which hosts they reach, whatever the command's text says. The settings are per user, in the home folder and not in the repository. Claude Code cloud sessions don't read the home folder, so the settings never reach them. The [trial on #623](https://github.com/jirikrucek/ricochet-app/issues/623#issuecomment-8007041707) has the measurements behind this section.

### Set up the sandboxes

In the dev container, which has the `bubblewrap` and `socat` that the sandboxes need, first create the two [data folders](deployment-guide.md#loading-production-data) the settings name, when they aren't there: `mkdir -p supabase/data/preview/backups supabase/data/production` in the main checkout. For a folder that is missing, each sandbox puts a placeholder in its place, and an agent then can't create `supabase/data/preview/scripts/`. Then:

1. **Claude Code**: add this to `~/.claude/settings.json`. An open session picks it up too.

   ```json
   "sandbox": {
     "enabled": true,
     "failIfUnavailable": true,
     "excludedCommands": [
       "npm run verify",
       "npm run test:integration *",
       "npm run test:e2e *",
       "npx supabase start *",
       "npx supabase stop *",
       "npx supabase status *",
       "npx supabase db reset",
       "git push *",
       "npm run worktree:add *",
       "npm run worktree:remove *"
     ],
     "filesystem": {
       "allowWrite": ["/workspaces"],
       "denyWrite": ["/workspaces/ricochet-app/supabase/data/preview/backups"],
       "denyRead": [
         "/workspaces/ricochet-app/supabase/data/production",
         "~/.claude/.credentials.json",
         "~/.codex",
         "~/.config/opencode",
         "~/.copilot",
         "~/.docker/config.json",
         "~/.local/share/opencode",
         "~/.supabase",
         "~/.t3/userdata/secrets"
       ]
     },
     "network": {
       "strictAllowlist": true,
       "allowedDomains": ["api.github.com", "github.com", "registry.npmjs.org"]
     }
   }
   ```

2. **Codex**: merge this into `~/.codex/config.toml`, with `default_permissions` above the first table and `network_proxy` in the `[features]` table it may already have, and start a new session. Keep `default_permissions`: without it Codex can't load its configuration.

   ```toml
   default_permissions = "keep-out-of-sensitive-data"

   [features]
   network_proxy = true

   [permissions.keep-out-of-sensitive-data]
   extends = ":workspace"

   [permissions.keep-out-of-sensitive-data.filesystem]
   "/workspaces/ricochet-app/supabase/data/preview/backups" = "read"
   "/workspaces/ricochet-app/supabase/data/production" = "deny"
   "~/.claude/.credentials.json" = "deny"
   "~/.codex/auth.json" = "deny"
   "~/.config/opencode" = "deny"
   "~/.copilot" = "deny"
   "~/.docker/config.json" = "deny"
   "~/.local/share/opencode" = "deny"
   "~/.npm" = "write"
   "~/.supabase" = "deny"
   "~/.t3/userdata/secrets" = "deny"

   [permissions.keep-out-of-sensitive-data.network]
   enabled = true

   [permissions.keep-out-of-sensitive-data.network.domains]
   "api.github.com" = "allow"
   "github.com" = "allow"
   "registry.npmjs.org" = "allow"
   ```

   In the permissions menu, keep **keep-out-of-sensitive-data** selected. Every built-in entry there, **Approve for me** and **Ask for approval** included, switches to a built-in profile, which drops everything this profile sets, its `deny` entries included.

3. **Codex's approval reviewer** (optional): to have an AI reviewer answer Codex's approval prompts instead of you, add this beside `default_permissions` and start a new session:

   ```toml
   approval_policy = "on-request"
   approvals_reviewer = "auto_review"
   ```

   Use these lines and not **Approve for me** in the permissions menu, which switches away from the profile, as step 2 says. To turn the reviewer off again, remove the `approvals_reviewer` line and start a new session.

   The reviewer can approve whatever Codex would otherwise ask you about, such as a command that leaves the sandbox to use Docker, network access, an MCP call or a file edit outside the writable folders. OpenAI says it [can make mistakes](https://learn.chatgpt.com/docs/sandboxing/auto-review), so weigh that against [what the sandboxes don't cover](#what-the-sandboxes-dont-cover) before you turn it on.

### Commands that need to leave the sandbox

`npm ci` and `gh api` work inside. These don't:

| Command | Blocked by |
| --- | --- |
| `npm run verify`, `npm run skills:scan`, `npm run test:integration`, `npm run test:e2e`, `npx supabase start`, `stop`, `status` and `db reset` | No access to the Docker socket |
| `git push` | No access to the socket of VS Code's GitHub login |
| `npm run worktree:add`, `npm run worktree:remove` | A read-only git folder |
| `npm run eval`, unless with `--dry-run` ([Evals Guide](evals-guide.md#run-it)) | No access to the logins of Claude Code and Codex |
| `git fetch`, `git add`, `git commit`: in Claude Code only in a worktree the session neither started in nor [entered](git-guide.md#worktrees), in Codex in every checkout | A read-only git folder |

- **Claude Code** runs the commands of `excludedCommands` outside the sandbox, but only when every command of the call is on that list: `git push | tail` stays inside and fails. A `cd <worktree path> && <command>` call, the form the [Git Guide](git-guide.md#worktrees) gives a session that couldn't move into its worktree, stays inside too, since `cd` isn't on the list. The list names only the Supabase CLI commands that work on the local stack, with `db reset` only without options, since options can point it at a hosted project. Claude Code repeats a call that failed inside with `dangerouslyDisableSandbox`, which goes through the normal permission check; in auto mode that check can approve it without asking you. For a `gh api` call, the `allow` rule in `.claude/settings.json` approves it, unless a `deny` rule or a hook stops it.
- **Codex** asks to run a command outside the sandbox. Don't add an `allow` rule for one to `~/.codex/rules/`: it would run there without asking.
- **`$TMPDIR`** inside Claude Code's sandbox differs from the one outside it, so a file that a command on one side writes there isn't found by that name on the other. Pass it by its literal absolute path.
- **Placeholders**: while a command runs in Claude Code's sandbox, the working folder shows files that aren't there, such as `.zshrc` and `.vscode`. Stage files by name, never with `git add -A`.
- **`format:check` and `test:unit` fail in Claude Code's sandbox** on a change that is fine: Prettier can't read the placeholders, and `post-review.unit.test.ts` fails for a cause not traced. Judge both by a run outside it, such as `npm run verify`.

### What the sandboxes don't cover

1. **What runs outside them**: MCP servers in both agents, and in Claude Code also hooks and the Read, Edit and Write tools, which follow the permission rules instead. Codex's documentation doesn't say whether its hooks run inside.
2. **An exempted or approved command**, which has no file or network limits, except that one approved in Codex still can't read a path its profile denies. That is how the [source of Codex 0.180.0](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/tools/sandboxing.rs) works, and OpenAI's documentation doesn't promise it. `npm run verify`, like the [fast checks](hooks-guide.md#run-the-fast-checks) hook in Claude Code, runs scripts the agent can edit, and access to Docker amounts to control of the dev container.
3. **Most files the settings don't name**, which stay readable, such as `~/.claude.json` and the GitHub CLI's login, which `gh api` needs. Claude Code also hides some login folders by default, such as `~/.ssh` and `~/.aws`. `github.com` is an allowed host, so data can be sent there.
4. **OpenCode and GitHub Copilot CLI**, which these settings don't reach.

So they stop an accidental read or an unexpected host, not an agent set on getting out. Keep the hook and deny rules for the [hosted projects](hooks-guide.md#keep-out-of-the-hosted-supabase-projects) and the [data folders](hooks-guide.md#keep-to-the-supabase-data-folders-agents-may-use) beside them.

## T3 Code

[T3 Code](https://github.com/pingdotgg/t3code) is a web and desktop interface for coding agents. In the dev container, [set it up](#set-it-up) to run Claude Code only. It uses the container's own Claude Code, with its login and its settings.

### Start it

1. Run `t3 serve` in a VS Code terminal in the main checkout, and keep the terminal open. `t3 up`, the background service, needs systemd, which the container doesn't run. The server doesn't start with the container on purpose: a paired client can run agents with your logins.
2. Open the pairing link it prints in the host's browser, or add it to the desktop app under **Settings → Environments**. VS Code forwards the server's port, 3773. When the port shown in VS Code's **Ports** view differs, because the host already uses 3773, put that port in the link.
3. A link works once and expires after 5 minutes: `t3 pair` prints a new one. Run it in the main checkout too: in a git worktree it looks for the server's data in that worktree instead of `~/.t3`, and finds no server. Treat the link as a password.

### Set it up

Do this once, before the first thread, with the server running. T3 Code keeps its settings, threads and paired clients in `~/.t3`, which survives a rebuild:

1. **Permissions**: in **Settings → Threads → New threads → Permissions**, pick **Auto**. The default, **Full access**, runs commands and edits without asking. No mode except a read-only one asks about T3 Code's own tools, `mcp__t3-code__*`: they are approved in advance and run outside the sandbox. Only `mcp__t3-code__pull_request_merge` and `mcp__t3-code__pull_request_review` are [denied](hooks-guide.md#block-merging-and-discarding).
2. **Providers**: in **Settings → Providers**, leave only Claude turned on. T3 Code sends Codex a sandbox policy of its own in every permission mode ([source of T3 Code 0.1.18](https://github.com/pingdotgg/t3code/blob/v0.1.18/apps/server/src/orchestration-v2/Adapters/CodexAdapter.ts)), which is expected to replace the profile from [Set up the sandboxes](#set-up-the-sandboxes). The other agents have no setup here yet.
3. **Project**: add the main checkout as a project, in the app or with `t3 project add /workspaces/ricochet-app`. `t3 serve` doesn't add the folder it starts in.
4. **Worktrees**: start threads in the current checkout, not in a new worktree. A worktree T3 Code makes lands in `~/.t3/worktrees`, without the setup that [`npm run worktree:add`](git-guide.md#worktrees) does, so let the agent create its worktree with that command.
5. **Secrets**: check that your own settings hide `~/.t3/userdata/secrets`, as [Set up the sandboxes](#set-up-the-sandboxes) shows. It holds the key that signs T3 Code's sessions and the secrets you save in T3 Code.
6. **Usage data**: T3 Code sends usage data by default, at the level **Minimal** ([what each level sends](https://github.com/pingdotgg/t3code/blob/v0.1.18/docs/user/telemetry.md)). To turn it off, pick **Off** in **Settings → General → Privacy & telemetry**, or start the server with `T3CODE_TELEMETRY_ENABLED=false t3 serve`, which overrides the setting.
7. **Keep awake**: in **Settings → Maintenance → Background activity**, turn off **Keep awake while agents work**, which is on by default. It needs `systemd-inhibit`, or `powershell.exe` on a WSL 2 kernel, and the container has neither, so it keeps nothing awake and `t3 serve` logs `keep-awake sleep inhibitor stopped` on each retry. To keep the host awake during a long run, use the host's own sleep settings.

### Revoke a paired client

`t3 auth session list` prints each paired client with its session ID, and `t3 auth session revoke <session-id>` revokes one. **Settings → Sharing & access** does the same in the app. Revoke a client you no longer use or don't recognize.

### Clear old versions

Each release the container updates to is downloaded to `~/.t3/runtime/versions`, about 480 MB unpacked, and nothing in the container removes the old ones. Stop the server first, since it may still run an older version. `ls ~/.t3/runtime/versions` lists the downloads and `t3 --version` prints the one in use. Remove each other one with `rm -r ~/.t3/runtime/versions/<version>`.

### Remove it

1. Stop the server with Ctrl+C in its terminal.
2. Check `~/.t3/worktrees` for work you want to keep, then delete T3 Code's data, which includes its threads, settings, paired clients, saved secrets and downloaded versions: `rm -rf ~/.t3 ~/.cache/t3code`. `t3 uninstall` isn't enough: it keeps `~/.t3/userdata` and the npm package.
3. Remove the npm package with `npm uninstall -g t3`. The next container start installs it and downloads a release again, so to keep it away, also take `t3` out of `.devcontainer/Dockerfile` and `updateNpmClis` in `.devcontainer/devcontainer.json`.

## Ready-for-agent cloud sessions

Adding `ready-for-agent` to an issue runs `.github/workflows/claude-code-implement.yml`, which starts a Claude Code cloud session for it and comments the session's link on the issue ([ADR 0029](../adr/ADR0029-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-started-by-the-label-alone.md)). The session follows [`.github/claude/implement-prompt.md`](../../.github/claude/implement-prompt.md) up to an open PR and watches the PR until it is merged or closed. The workflow does no more than start the session: what the session does, and every instruction it follows, is in that prompt. Why it is built this way: ADR 0029 and the ADRs it builds on, [ADR 0026](../adr/ADR0026-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions.md), [ADR 0027](../adr/ADR0027-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-gated-by-issue-author.md) and [ADR 0028](../adr/ADR0028-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-that-read-the-live-issue.md). ADR 0029 also explains the two guards on the task's token, the issue's author and the `claude-code-implement` environment: keep both.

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

- **Who can start one**: only an issue opened by the repository's owner or a collaborator starts a session, because its title and body become the agent's specification. To hand someone else's issue to the agent, open a new issue with the content you've checked, and close theirs as a duplicate. Sessions act as the owner, so their issues would pass too. What holds them back is the rule on who changes a turn label, in the Triage Guide's [Labels](triage-guide.md#labels) section.
- **Before labelling**: move the issue to Todo. A session implements no issue in Backlog: [Take the issue](../../.github/claude/implement-prompt.md#1-take-the-issue) in its prompt says what it does instead.
- **Cost**: every labelled issue starts its own session at once, on the maintainer's Claude plan, and the scheduled task takes at most 30 starts an hour. Label a batch one issue at a time.
- **Continue or retry**: remove and add `ready-for-agent` again. A new session continues from the issue's workflow checklist.
- **Edit a running issue**: a session reads the issue again before each step of the Change Workflow, so an edit reaches it at its next step, with no relabelling. To redo work it has already finished, tell the session.
- **Spot a stuck session**: the trigger's comment says when a start couldn't be confirmed. A session that stopped later leaves the issue or its PR with no new checklist tick, commit or reply. A session renames itself to `#<number> <issue title>`, so the list at claude.ai/code shows which issue it works on. One that couldn't keeps the scheduled task's name and says so on the issue. When the trigger's newest comment on the issue has a link (a `cse_` session ID), that link is the sure way to find the session for that issue. Without one, look in the scheduled task's runs on claude.ai. Open the session to see why it stopped, and continue or retry.
- **Turn it off**: `gh variable delete CLAUDE_IMPLEMENT_ROUTINE_ID --env claude-code-implement`, after which the workflow skips with a warning, or `gh workflow disable claude-code-implement.yml`. Stop a running session from its page on claude.ai, and pause the scheduled task or delete its API token at claude.ai/code/routines.

### Set it up

1. **Scheduled task** at claude.ai/code/routines: this repository; model Sonnet 5.5 with effort High; the Claude_Code_Remote connector; the "Auto-fix pull requests" behavior turned on, so the platform watches every PR a session opens, as does the session's own subscription where it has the tool; and the saved prompt "Read `.github/claude/implement-prompt.md` on `main` and follow it for the issue named in the `<routine-fire-payload>` block." Add an API trigger and generate its token.
2. **Cloud environment** of the task: one of its own, named `ricochet-app`, chosen in the scheduled task's settings, so a new or renamed environment has to be selected there too, with network access Limited, Allow package managers checked and these allowed domains, which serve the ghcr.io and public.ecr.aws image layers and the Playwright browser:
   ```
   pkg-containers.githubusercontent.com
   d2glxqk2uabbnd.cloudfront.net
   cdn.playwright.dev
   ```
3. **Repository**: the `claude-code-implement` environment, with `main` as its only deployment branch; the task's token as its `CLAUDE_IMPLEMENT_ROUTINE_TOKEN` secret; and the task's `trig_` ID as the `CLAUDE_IMPLEMENT_ROUTINE_ID` variable of that environment, next to the token.

## OpenCode review

[`opencode-review.yml`](../../.github/workflows/opencode-review.yml) runs OpenCode on a PR and posts its findings as one review. Which PRs it runs on, and why it has two jobs, is in the [GitHub Automation Guide](github-automation-guide.md).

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
    R->>X: events-1.jsonl
    X->>R: review.json, or an error when the reply holds no valid review
    opt No valid review in the first reply
        R->>R: opencode run once more
        R->>X: events-2.jsonl
        X->>R: review.json, or an error that fails the job
    end
    R->>R: Fail when review.json contains the API key
    R->>A: review.json and pr.diff
    A->>P: Download
    P->>S: Run
    S->>S: Validate the reply, keep comments on lines the diff shows
    S->>GH: One review, event COMMENT
```

- The agent is given read, glob and grep only, by `review-agent.json`. That file, the prompt, `extract-review.mjs`, the OpenCode lockfile and the workflow file all come from the PR's head commit, next to the `OPENCODE_API_KEY` secret. What keeps the key from outsiders is that only PRs from branches of this repository run the review, and those need write access ([#229](https://github.com/jirikrucek/ricochet-app/issues/229) records why running these files from the base commit was not planned).
- The review job deletes every symlink from the checkout before the agent runs, because the agent could follow one to the process environment, and it searches the reply for the key before uploading it. The search catches a verbatim copy only.
- The model comes from the `OPENCODE_MODEL` variable, with a default in the workflow.
- Set `DRY_RUN=true` to make `post-review.sh` print the review instead of posting it.

## Reaching a session's record

`/retro` reads the record of the session that made a change, so step 12 of the [Change Workflow](../../AGENTS.md#change-workflow) runs it where that record is:

- **In the session itself**, while it is open.
- **From any session**, for a local session, by naming the session that made the change.
- **On claude.ai**, for a cloud session: its record isn't on the local machine, so open the session there and type `/retro` in it.
