# Triage Guide

An issue has a [type](#type), a turn [label](#labels) and a [status](#status). The turn and the status are independent: an issue In progress with `ready-for-agent` has a cloud session working on it, and one In progress with `ready-for-human` has a human working on it, or an agent waiting for the human's answer.

## Type

The type says what the change does. An issue has exactly one, set as its [GitHub issue type](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-types-in-an-organization), and it alone decides which steps of the [Change Workflow](../../AGENTS.md#change-workflow) the issue takes. A PR can't have one. Pick it from the files the change touches, in this order:

1. A change that touches the **app files** (`src/`, `supabase/`, `public/`, `index.html`, `tests/`), `openspec/specs/` or `openspec/changes/` takes the one of `feature`, `improvement`, `feature-bug`, `bug` and `refactor` that names its intent, whatever else it touches: a feature's or a bug's type chosen as [Scenario tests](#scenario-tests) says.
2. Otherwise, a change that touches only the files `docs` covers takes `docs`.
3. Otherwise, a change that touches only the files `harness` and `docs` cover takes `harness`.
4. Otherwise, it takes `chore`.

`npm run docs:check` fails when a tracked file matches no name in the **Covers** column: a folder ending in `/`, a file, or a tool name such as `vite` for `vite.config.ts`.

| Type | Meaning | Covers | Color |
| --- | --- | --- | --- |
| `feature` | New or changed behavior that adds or changes a spec scenario; made through an OpenSpec change | App behavior changes, and the change adds or changes a scenario: app files, `openspec/specs/`, `openspec/changes/` | blue |
| `improvement` | New or changed behavior that adds or changes no spec scenario; made without an OpenSpec change | App behavior changes, and the change adds or changes no scenario: app files | green |
| `feature-bug` | Bug whose fix adds or changes a spec scenario; fixed through an OpenSpec change | App behaves wrongly, and the fix adds or changes a scenario: app files, `openspec/specs/`, `openspec/changes/` | orange |
| `bug` | Bug whose fix changes no spec scenario; fixed without an OpenSpec change | App behaves wrongly, and the fix changes no scenario: app files | red |
| `refactor` | Restructuring of app code, tests or specs that keeps the app's behavior | App code, tests or specs change, behavior unchanged: app files, removals from `openspec/specs/` | purple |
| `docs` | Documentation only: docs/, glossary/ and README | `docs/` (guides, standards, ADRs, references, audit, research), `glossary/`, `README.md`, `LICENSE` | gray |
| `harness` | Agent setup: AGENTS.md, CLAUDE.md, DESIGN.md, skills and their evals, agent settings and OpenSpec config | `AGENTS.md`, `CLAUDE.md`, `DESIGN.md`, `.agents/`, `.claude/`, `.codex/`, `evals/`, `skills-lock.json`, `openspec/config.yaml`, `openspec/schemas/` | pink |
| `chore` | Dependencies, tooling, CI, build, dev container or deployment | `package.json`, `package-lock.json`, tool configs (`vite`, `vitest`, `playwright`, `eslint`, `prettier` with `.prettierrc.json`, `tsconfig`, `components.json`, `.lintstagedrc.json`), root dotfiles (`.gitignore`, `.prettierignore`, `.env.example`, `.npmrc`), `CODEOWNERS`, `.husky/`, `checks/`, `tools/`, `.github/`, `.devcontainer/`, `vercel.json` | yellow |

A type maps to the branch type of its [Change Workflow](../../AGENTS.md#change-workflow) branch, and to the commit type its PR title usually takes; a PR title may take another commit type that fits its change better:

| Type | Branch type | Commit type |
| --- | --- | --- |
| `feature` | `feature` | `feat` |
| `improvement` | `feature` | `feat`, or `perf` for a performance change |
| `feature-bug` | `bugfix` | `fix` |
| `bug` | `bugfix` | `fix` |
| `refactor` | `chore` | `refactor` |
| `docs` | `chore` | `docs` |
| `harness` | `chore` | `chore` |
| `chore` | `chore` | `chore`, `build`, `ci` or `test` |

### Scenario tests

A new or changed behavior takes `feature` when the change adds or changes a scenario that passes all three tests below, and `improvement` otherwise. A bug likewise takes `feature-bug` when its fix does, and `bug` otherwise:

1. **A user meets it**: a visitor or player meets the behavior in the running app, through their own actions or a state outside the app, such as a server error or an empty table, which a test may simulate ([Testing Standard](../standards/testing-standard.md)). A state only a defect in the app's own code causes, such as a component that throws while rendering, doesn't count.
2. **A user perceives it**: the scenario checks what the user sees or does, in the [glossary](../../glossary/)'s terms, not a px value, a class name, a monitoring event or a log.
3. **It belongs in the spec**: a product owner would keep the scenario in `openspec/specs/` for good.

A bug that breaks a scenario already in the spec is a `bug`: the spec is right, so an OpenSpec change would have no delta to make. That scenario's E2E test proves the fix, strengthened first when it missed the bug.

A `feature` or `feature-bug` takes the OpenSpec steps, and the E2E tests of its scenarios prove it. Its parts that fail the three tests get no scenario: its proposal lists them under **Below the Spec** ([`openspec/config.yaml`](../../openspec/config.yaml)), and the tests below prove them. An `improvement` or `bug` takes only the steps the [Change Workflow](../../AGENTS.md#change-workflow) gives to `all` and to all but `docs` and `harness`. An `improvement`, or a `bug` that breaks no scenario, is proven by a unit or integration test that fails before the change and passes after it, or by an internals test in `tests/e2e/internals/` only when nothing below a browser reproduces the behavior ([Testing Standard](../standards/testing-standard.md#spec-scenarios)).

Whoever sets the issue's type applies the three tests. The human checks the type on moving the issue out of Backlog, and changes it when it is wrong. The [issue type check](#issue-type-check) catches a wrong type later, from the diff.

A requirement in `openspec/specs/` that fails the three tests may be removed in a `refactor`, together with its E2E test, once a unit, integration or internals test, named in the PR's **Evidence**, proves the behavior it stated: undo that behavior and the test goes red.

### Issue type check

The **issue type check** keeps the issue's type in step with the files the change touches. Step 8 of the [Change Workflow](../../AGENTS.md#change-workflow) runs it, and step 9 runs it again after any code change.

1. Run `git fetch origin main`. If it fails, stop and report the fetch error. After it succeeds, when the issue has no type, stop and ask the human which one it takes. Check the type against the files in `git diff origin/main...HEAD`, as [Type](#type) says. When a file matches no type's **Covers** column, stop and ask the human.
2. When the issue's type is `refactor` and the diff changes app behavior, such as a test's expected value, a change under `supabase/migrations/`, an `openspec/changes/` file, or an `openspec/specs/` change other than a removal [Scenario tests](#scenario-tests) allows, stop and ask the human whether to swap `refactor` for `feature`, `improvement`, `feature-bug` or `bug`.
3. When the issue's type is `improvement` or `bug` and the diff changes a file under `openspec/specs/` or `openspec/changes/`, or adds an E2E test outside `tests/e2e/internals/`, stop and ask the human whether to swap `improvement` for `feature`, or `bug` for `feature-bug`, as [Scenario tests](#scenario-tests) says.
4. When the diff calls for another type, such as a `docs` issue whose diff now touches a file only `chore` covers, stop and ask the human before changing it. Once the human approves, change the type, update the [workflow checklist](issue-tracker-guide.md#workflow-checklist) to the new type's steps, and take the added ones before the current step before going on.

Done when the issue has a type, and the numbered rules in [Type](#type) give the diff that type.

## Labels

The labels say whose turn it is: an open issue has exactly one, naming who acts next.

| Label | Meaning | Color |
| --- | --- | --- |
| `ready-for-human` | A human acts next (HITL, human in the loop): implement, give information, decide or review | `006b75` |
| `ready-for-agent` | An agent acts next (AFK, away from keyboard): work on it unattended | `0e8a16` |

A new issue opens with `ready-for-human`, since the maintainer triages it next. Adding `ready-for-agent` to an issue opened by the repository's owner or a collaborator starts a Claude Code cloud session that implements it, at once and on the maintainer's Claude plan: see [Ready-for-agent cloud sessions](harness-guide.md#ready-for-agent-cloud-sessions).

Who changes the label:

- **To `ready-for-agent`**: only the maintainer, because it starts a session. An agent, in a local or a cloud session, never adds it, neither when it creates an issue nor later: it leaves that to the maintainer.
- **To `ready-for-human`**: the maintainer, or the agent working on the issue once a human has to act next, such as to answer a question or to review the open PR. [`.github/claude/implement-prompt.md`](../../.github/claude/implement-prompt.md) says exactly when a cloud session swaps it.

Dependabot's pull requests carry `ready-for-human` too, set in [`.github/dependabot.yml`](../../.github/dependabot.yml), since a human reviews each one.

## Keeping GitHub in sync

The tables with a **Color** column above are the source of truth for the GitHub issue types and labels: name, meaning (the GitHub description) and color. When GitHub differs from them, change GitHub to match. `R` and the `gh api` conventions are those of the [Issue Tracker Guide's Commands](issue-tracker-guide.md#commands); put a label's name in a URL percent-encoded.

- List the types: `gh api R/issue-types --jq '.[] | {name, description, color, is_enabled}'`.
- Add, change, disable or remove a type: ask the owner to do it in the account settings, under **Planning > Issue types**. The types belong to the owner's account, so a change reaches its other repositories too.
- List the labels: `gh api --paginate R/labels --jq '.[] | {name, description, color}'`.
- Add a label: `gh api R/labels -f name='<name>' -f description='<meaning>' -f color='<color>'`.
- Change a label: `gh api -X PATCH R/labels/<name> -f description='<meaning>' -f color='<color>'`, and add `-f new_name='<new name>'` to rename it.
- Remove a label: `gh api -X DELETE R/labels/<name>`.

## Status

GitHub's issue status says how far an issue has come. Statuses are in public preview, so GitHub may still change them ([About issue statuses](https://docs.github.com/en/issues/tracking-your-work-with-issues/learning-about-issues/about-issue-statuses)). Read and set an issue's status with the [Issue Tracker Guide's Commands](issue-tracker-guide.md#commands).

| Status | Means | Moved there by |
| --- | --- | --- |
| Backlog | Waiting for a human to choose it | GitHub, when the issue is opened |
| Todo | Chosen for implementation, not started | A human, on choosing the issue and checking its type ([Scenario tests](#scenario-tests)); GitHub, when a human assigns a person |
| In progress | Someone works on it | Whoever starts the work, at step 2 of the [Change Workflow](../../AGENTS.md#change-workflow); GitHub, when a linked PR is a draft, goes back to draft or closes unmerged |
| In review | Its PR is ready for review | GitHub, when a linked PR is ready for review |
| Done | Closed as completed | GitHub, when a linked PR merges, or closing the issue as [completed](#closing) |
| Not planned, Duplicate | Closed for the reason the status names | The maintainer, on [closing](#closing) the issue |

Only a human moves an issue out of Backlog, one an agent opened included, because moving it to Todo is the choice to implement it. An agent never sets Todo.

A **linked** PR is one in this repository whose body closes the issue (`Closes #<number>`), or one added in the issue's **Development** section. GitHub moves only open issues this way.

### Closing

GitHub's close reason records how an issue ended, and sets the matching status, so no label does. Close with the reason that fits:

- **Completed** (status Done): the work is done. A merged PR with `Closes #<number>` does this.
- **Not planned**: the issue will not be worked on. Comment the reason.
- **Duplicate**: the issue already exists. Comment a link to the original.
