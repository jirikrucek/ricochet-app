# Triage Labels Guide

Labels fall into two groups. The tables below are the source of truth for the repo's GitHub labels: name, meaning (the GitHub description) and color.

| Group | Question it answers         | Labels per issue                                      |
| ----- | --------------------------- | ----------------------------------------------------- |
| Type  | What does the issue change? | One or more, since one change can touch several areas |
| State | Whose turn is it?           | Exactly one on an open issue                          |

## Type

Add each label whose **Covers** column names the files the issue touches. The **app files** (`src/`, `supabase/`, `public/`, `index.html`, `tests/`) take one label of `bug`, `enhancement` and `refactor`: the one that names the change's intent. `openspec/specs/` and `openspec/changes/` change app behavior, so they take `bug` or `enhancement`. The type labels decide which steps of the [Change Workflow](../../AGENTS.md#change-workflow) an issue takes.

| Label           | Meaning                                                                              | Covers                                                                                                                                                                                                                                                                                                                                        | Color    |
| --------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `bug`           | Something in the app isn't working                                                   | App behaves wrongly: app files, `openspec/specs/`, `openspec/changes/`                                                                                                                                                                                                                                                                        | `d73a4a` |
| `enhancement`   | New feature or improvement to the app                                                | App behavior changes: app files, `openspec/specs/`, `openspec/changes/`                                                                                                                                                                                                                                                                       | `a2eeef` |
| `refactor`      | Restructuring of app code or tests that keeps the app's behavior                     | App code changes, behavior unchanged: app files                                                                                                                                                                                                                                                                                               | `d4c5f9` |
| `documentation` | Improvements or additions to documentation in docs/, glossary/, README and DESIGN.md | `docs/` (guides, standards, ADRs, references, audit), `glossary/`, `README.md`, `DESIGN.md`                                                                                                                                                                                                                                                   | `0075ca` |
| `dependencies`  | Updates to dependencies in package.json and GitHub Actions versions                  | `package.json`, `package-lock.json`, GitHub Actions version updates in `.github/workflows/`                                                                                                                                                                                                                                                                                                           | `0366d6` |
| `config`        | Configuration of tooling, CI, build, dev container, deployment                       | Tool configs (`vite`, `vitest`, `playwright`, `eslint`, `prettier` with `.prettierrc.json`, `tailwind`, `tsconfig`, `components.json`, `.lintstagedrc.json`, `openspec/config.yaml`, `openspec/schemas/`), root dotfiles (`.gitignore`, `.prettierignore`, `.env.example`), `.husky/`, `checks/`, `.github/`, `.devcontainer/`, `vercel.json` | `c5def5` |
| `harness`       | Agent setup: AGENTS.md, CLAUDE.md, agent skills                                      | `AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`, `skills-lock.json`                                                                                                                                                                                                                                                                          | `5319e7` |

## State

The state names who acts next on an open issue.

| Label             | Meaning                                                                | Color    |
| ----------------- | ---------------------------------------------------------------------- | -------- |
| `needs-triage`    | Maintainer needs to evaluate this issue                                | `fbca04` |
| `ready-for-human` | A human acts next (HITL, human in the loop): implement, give information, decide or review | `006b75` |
| `ready-for-agent` | An agent acts next (AFK, away from keyboard): work on it unattended    | `0e8a16` |

A new issue starts at `needs-triage`. Adding `ready-for-agent` to an issue opened by the repository's owner or a collaborator starts a Claude Code cloud session that implements it, at once and on the maintainer's Claude plan: see [Ready-for-agent issues](issue-tracker-guide.md#ready-for-agent-issues).

## Closing

GitHub's close reason records how an issue ended, so no label does. Close with the reason that fits:

- **Completed**: the work is done. A merged PR with `Closes #<number>` does this.
- **Not planned**: the issue will not be worked on. Comment the reason.
- **Duplicate**: the issue already exists. Comment a link to the original.

## Keeping GitHub in sync

When the repository's labels differ from the tables above, change GitHub to match them. `R` and the `gh api` conventions are those of the [Issue Tracker Guide's Commands](issue-tracker-guide.md#commands); put a label's name in a URL percent-encoded.

- List the labels: `gh api --paginate R/labels --jq '.[] | {name, description, color}'`.
- Add a label: `gh api R/labels -f name='<name>' -f description='<meaning>' -f color='<color>'`.
- Change a label: `gh api -X PATCH R/labels/<name> -f description='<meaning>' -f color='<color>'`, and add `-f new_name='<new name>'` to rename it.
- Remove a label: `gh api -X DELETE R/labels/<name>`.
