# Triage Guide

An issue carries [labels](#labels) and a [status](#status), and the two are independent: an issue In progress with `ready-for-agent` has a cloud session working on it, and one In progress with `ready-for-human` has a human working on it, or an agent waiting for the human's answer.

## Labels

Labels fall into two groups. The tables below are the source of truth for the repo's GitHub labels: name, meaning (the GitHub description) and color.

| Group | Question it answers         | Labels per issue                                      |
| ----- | --------------------------- | ----------------------------------------------------- |
| Type  | What does the change do?    | Exactly one, which decides the issue's workflow steps |
| Turn  | Whose turn is it?           | Exactly one on an open issue                          |

### Type

An issue takes exactly one type label, and that type alone decides which steps of the [Change Workflow](../../AGENTS.md#change-workflow) it takes. Pick it from the files the change touches, in this order:

1. A change that touches the **app files** (`src/`, `supabase/`, `public/`, `index.html`, `tests/`), `openspec/specs/` or `openspec/changes/` takes the one of `feature`, `improvement`, `feature-bug`, `bug` and `refactor` that names its intent, whatever else it touches: a feature's or a bug's type chosen as [Scenario tests](#scenario-tests) says.
2. Otherwise, a change that touches only the files `docs` covers takes `docs`.
3. Otherwise, it takes `chore`.

`npm run docs:check` fails when a tracked file matches no name in the **Covers** column: a folder ending in `/`, a file, or a tool name such as `vite` for `vite.config.ts`.

| Label         | Meaning                                                                                        | Covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Color    |
| ------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `feature`     | New or changed behavior that adds or changes a spec scenario; made through an OpenSpec change  | App behavior changes, and the change adds or changes a scenario: app files, `openspec/specs/`, `openspec/changes/`                                                                                                                                                                                                                                                                                                                                                                        | `a2eeef` |
| `improvement` | New or changed behavior that adds or changes no spec scenario; made without an OpenSpec change | App behavior changes, and the change adds or changes no scenario: app files                                                                                                                                                                                                                                                                                                                                                                                                               | `bfe9ef` |
| `feature-bug` | Bug whose fix adds or changes a spec scenario; fixed through an OpenSpec change                | App behaves wrongly, and the fix adds or changes a scenario: app files, `openspec/specs/`, `openspec/changes/`                                                                                                                                                                                                                                                                                                                                                                            | `b60205` |
| `bug`         | Bug whose fix changes no spec scenario; fixed without an OpenSpec change                       | App behaves wrongly, and the fix changes no scenario: app files                                                                                                                                                                                                                                                                                                                                                                                                                           | `d73a4a` |
| `refactor`    | Restructuring of app code, tests or specs that keeps the app's behavior                        | App code, tests or specs change, behavior unchanged: app files, removals from `openspec/specs/`                                                                                                                                                                                                                                                                                                                                                                                           | `d4c5f9` |
| `docs`        | Documentation only: docs/, glossary/, README and DESIGN.md                                     | `docs/` (guides, standards, ADRs, references, audit), `glossary/`, `README.md`, `DESIGN.md`                                                                                                                                                                                                                                                                                                                                                                                               | `0075ca` |
| `chore`       | Dependencies, tooling, CI, build, dev container, deployment or agent setup                     | `package.json`, `package-lock.json`, tool configs (`vite`, `vitest`, `playwright`, `eslint`, `prettier` with `.prettierrc.json`, `tailwind`, `tsconfig`, `components.json`, `.lintstagedrc.json`, `openspec/config.yaml`, `openspec/schemas/`), root dotfiles (`.gitignore`, `.prettierignore`, `.env.example`, `.npmrc`), `CODEOWNERS`, `.husky/`, `checks/`, `.github/`, `.devcontainer/`, `vercel.json`, `AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`, `skills-lock.json` | `c5def5` |

A type maps to the branch type of its [Change Workflow](../../AGENTS.md#change-workflow) branch, and to the commit type its PR title usually takes; a PR title may take another commit type that fits its change better:

| Type          | Branch type | Commit type                                   |
| ------------- | ----------- | --------------------------------------------- |
| `feature`     | `feature`   | `feat`                                        |
| `improvement` | `feature`   | `feat`, or `perf` for a performance change    |
| `feature-bug` | `bugfix`    | `fix`                                         |
| `bug`         | `bugfix`    | `fix`                                         |
| `refactor`    | `chore`     | `refactor`                                    |
| `docs`        | `chore`     | `docs`                                        |
| `chore`       | `chore`     | `chore`, `build`, `ci` or `test`              |

#### Scenario tests

A new or changed behavior takes `feature` when the change adds or changes a scenario that passes all three tests below, and `improvement` otherwise. A bug likewise takes `feature-bug` when its fix does, and `bug` otherwise:

1. **A user meets it**: a visitor or player meets the behavior in the running app, through their own actions or a state outside the app, such as a server error or an empty table, which a test may simulate ([Testing Standard](../standards/testing-standard.md)). A state only a defect in the app's own code causes, such as a component that throws while rendering, doesn't count.
2. **A user perceives it**: the scenario checks what the user sees or does, in the [glossary](../../glossary/)'s terms, not a px value, a class name, a monitoring event or a log.
3. **It belongs in the spec**: a product owner would keep the scenario in `openspec/specs/` for good.

A bug that breaks a scenario already in the spec is a `bug`: the spec is right, so an OpenSpec change would have no delta to make. That scenario's E2E test proves the fix, strengthened first when it missed the bug.

A `feature` or `feature-bug` takes the OpenSpec steps, and the E2E tests of its scenarios prove it. Its parts that fail the three tests get no scenario: its proposal lists them under **Below the Spec** ([`openspec/config.yaml`](../../openspec/config.yaml)), and the tests below prove them. An `improvement` or `bug` takes only the steps the [Change Workflow](../../AGENTS.md#change-workflow) gives to `all` and to `all but docs`. An `improvement`, or a `bug` that breaks no scenario, is proven by a unit or integration test that fails before the change and passes after it, or by an internals test in `tests/e2e/internals/` only when nothing below a browser reproduces the behavior ([Testing Standard](../standards/testing-standard.md#spec-scenarios)).

Whoever labels the issue applies the three tests. The human checks the label on moving the issue out of Backlog, and swaps it when it is wrong. The [label check](#label-check) catches a wrong label later, from the diff.

A requirement in `openspec/specs/` that fails the three tests may be removed in a `refactor`, together with its E2E test, once a unit, integration or internals test, named in the PR's **Evidence**, proves the behavior it stated: undo that behavior and the test goes red.

#### Label check

The **label check** keeps the issue's one type label in step with the files the change touches. Step 8 of the [Change Workflow](../../AGENTS.md#change-workflow) runs it, and step 9 runs it again after any code change.

1. Run `git fetch origin main`. If it fails, stop and report the fetch error. After it succeeds, when the issue has no type label or more than one, stop and ask the human which one it takes. Check the type against the files in `git diff origin/main...HEAD`, as [Type](#type) says. When a file matches no type's **Covers** column, stop and ask the human.
2. When the issue is labeled `refactor` and the diff changes app behavior, such as a test's expected value, a change under `supabase/migrations/`, an `openspec/changes/` file, or an `openspec/specs/` change other than a removal [Scenario tests](#scenario-tests) allows, stop and ask the human whether to swap `refactor` for `feature`, `improvement`, `feature-bug` or `bug`.
3. When the issue is labeled `improvement` or `bug` and the diff changes a file under `openspec/specs/` or `openspec/changes/`, or adds an E2E test outside `tests/e2e/internals/`, stop and ask the human whether to swap `improvement` for `feature`, or `bug` for `feature-bug`, as [Scenario tests](#scenario-tests) says.
4. When the diff calls for another type, such as a `docs` issue whose diff now touches a file only `chore` covers, stop and ask the human before swapping it. Once the human approves, swap the label, update the [workflow checklist](issue-tracker-guide.md#workflow-checklist) to the new type's steps, and take the added ones before the current step before going on.

Done when the issue has exactly one type label, and the diff fits it by the numbered rules in [Type](#type): one of the rule 1 types when the diff touches its files, `docs` when the diff touches only files `docs` covers, and `chore` otherwise.

### Turn

The turn names who acts next on an open issue.

| Label             | Meaning                                                                | Color    |
| ----------------- | ---------------------------------------------------------------------- | -------- |
| `ready-for-human` | A human acts next (HITL, human in the loop): implement, give information, decide or review | `006b75` |
| `ready-for-agent` | An agent acts next (AFK, away from keyboard): work on it unattended    | `0e8a16` |

A new issue opens with `ready-for-human`, since the maintainer triages it next. Adding `ready-for-agent` to an issue opened by the repository's owner or a collaborator starts a Claude Code cloud session that implements it, at once and on the maintainer's Claude plan: see [Ready-for-agent issues](issue-tracker-guide.md#ready-for-agent-issues).

### Keeping GitHub in sync

When the repository's labels differ from the tables above, change GitHub to match them. `R` and the `gh api` conventions are those of the [Issue Tracker Guide's Commands](issue-tracker-guide.md#commands); put a label's name in a URL percent-encoded.

- List the labels: `gh api --paginate R/labels --jq '.[] | {name, description, color}'`.
- Add a label: `gh api R/labels -f name='<name>' -f description='<meaning>' -f color='<color>'`.
- Change a label: `gh api -X PATCH R/labels/<name> -f description='<meaning>' -f color='<color>'`, and add `-f new_name='<new name>'` to rename it.
- Remove a label: `gh api -X DELETE R/labels/<name>`.

## Status

GitHub's issue status says how far an issue has come. Statuses are in public preview, so GitHub may still change them ([About issue statuses](https://docs.github.com/en/issues/tracking-your-work-with-issues/learning-about-issues/about-issue-statuses)). Read and set an issue's status with the [Issue Tracker Guide's Commands](issue-tracker-guide.md#commands).

| Status                 | Means                                   | Moved there by                                                                                                                                                           |
| ---------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Backlog                | Waiting for a human to choose it        | GitHub, when the issue is opened                                                                                                                                         |
| Todo                   | Chosen for implementation, not started  | A human, on choosing the issue and checking its type label ([Scenario tests](#scenario-tests)); GitHub, when a human assigns a person                                                       |
| In progress            | Someone works on it                     | Whoever starts the work, at step 2 of the [Change Workflow](../../AGENTS.md#change-workflow); GitHub, when a linked PR is a draft, goes back to draft or closes unmerged |
| In review              | Its PR is ready for review              | GitHub, when a linked PR is ready for review                                                                                                                             |
| Done                   | Closed as completed                     | GitHub, when a linked PR merges, or closing the issue as [completed](#closing)                                                                                           |
| Not planned, Duplicate | Closed for the reason the status names  | The maintainer, on [closing](#closing) the issue                                                                                                                         |

Only a human moves an issue out of Backlog, one an agent opened included, because moving it to Todo is the choice to implement it. An agent never sets Todo.

A **linked** PR is one in this repository whose body closes the issue (`Closes #<number>`), or one added in the issue's **Development** section. GitHub moves only open issues this way.

### Closing

GitHub's close reason records how an issue ended, and sets the matching status, so no label does. Close with the reason that fits:

- **Completed** (status Done): the work is done. A merged PR with `Closes #<number>` does this.
- **Not planned**: the issue will not be worked on. Comment the reason.
- **Duplicate**: the issue already exists. Comment a link to the original.
