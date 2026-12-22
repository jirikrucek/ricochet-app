# Harness Guide

How the agent harnesses, Claude Code and Codex, are set up to run the repository's agents.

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

- **Who can start one**: only an issue opened by the repository's owner or a collaborator starts a session, because its title and body become the agent's specification. To hand someone else's issue to the agent, open a new issue with the content you've checked, and close theirs as a duplicate. Sessions act as the owner, so their issues would pass too: they open issues with `ready-for-human` and leave `ready-for-agent` to you.
- **Before labelling**: move the issue to Todo. A session that finds its issue in Backlog says so, swaps `ready-for-agent` for `ready-for-human`, and ends without starting the Change Workflow.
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

## Reaching a session's record

`/retro` reads the record of the session that made a change, so step 12 of the [Change Workflow](../../AGENTS.md#change-workflow) runs it where that record is:

- **In the session itself**, while it is open.
- **From any session**, for a local session, by naming the session that made the change.
- **On claude.ai**, for a cloud session: its record isn't on the local machine, so open the session at claude.ai/code and type `/retro` there.
