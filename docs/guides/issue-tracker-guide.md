# Issue Tracker Guide

Issues and PRDs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Write an issue**: write the title and body with the `/issue` skill, using this repo's conventions:
  - **Kind**: an `enhancement` is a feature, a `bug` is a bug, and an issue with any other type label is a chore.
  - **Labels**: the type labels from the **Covers** column of the [Triage Labels Guide](triage-labels-guide.md), plus `needs-triage` on a new issue.
  - **Terms**: the terms in [`glossary/`](../../glossary/); a user story's role comes from `glossary/business.md` (a visitor, a player).
  - **Environments**: a bug's steps to reproduce name local, Preview or Production.
- **Create an issue**: `gh issue create --title "..." --body "..." --label needs-triage --label <type>`, with one `--label` per type label. Use a heredoc for multi-line bodies.
- **Rewrite an issue**: `gh issue edit <number> --title "..." --body "..."`, adding a missing type label with `--add-label`. The state label stays as it is.
- **Read an issue**: `gh issue view <number> --json title,body,labels,comments`.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Comment on an issue**: `gh issue comment <number> --body "..."`. It prints the comment's URL; the number after `#issuecomment-` is the comment id.
- **Tick the workflow checklist**: rewrite its comment by id, `gh api -X PATCH repos/{owner}/{repo}/issues/comments/<id> -F body=@<file>`, with the whole updated checklist in `<file>`. Find the id with `gh api repos/{owner}/{repo}/issues/<number>/comments --jq '.[] | select(.body | startswith("## Workflow checklist")) | .id'`. Editing by id keeps later comments untouched, unlike `--edit-last`.
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --reason "completed|not planned|duplicate" --comment "..."`, with one of the three reasons.
- **Audit log**: `/codebase-audit` keeps its memory across runs on one issue titled `Codebase audit log`, labelled `harness` and `ready-for-human`. It stays open and pinned, and each run adds one comment: the audited commit, the vetted findings with the issues created from them, and the findings it considered and rejected. Find it with `gh issue list --state open --search '"Codebase audit log" in:title' --json number,title`, and read its runs with `gh issue view <number> --json comments`.

Infer the repo from `git remote -v` — `gh` does this automatically when run inside a clone.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either — resolve with `gh pr view 42` and fall back to `gh issue view 42`.
