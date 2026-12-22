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
