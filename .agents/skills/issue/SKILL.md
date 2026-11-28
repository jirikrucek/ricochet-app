---
name: issue
description: "Use when creating an issue or rewriting its body."
---

Write the issue so a reader who knows only the repo can tell why it matters, what changes, and when it is done.

## Steps

1. **Labels**: pick the type labels from the **Covers** column of [`docs/guides/triage-labels-guide.md`](../../../docs/guides/triage-labels-guide.md), plus `needs-triage` on a new issue.
2. **Title**: an imperative sentence naming the change, like a commit subject without its type prefix: `Fix white-on-primary contrast in the error fallback button`.
3. **Body**: fill the template below, in its order. Keep **User story** only for an `enhancement`, and **Steps to reproduce** and **Expected and actual** only for a `bug`. Use the terms in [`glossary/`](../../../glossary/), and keep prose brief.
4. **Publish**: create a new issue with the create command in [`docs/guides/issue-tracker-guide.md`](../../../docs/guides/issue-tracker-guide.md). Rewrite an existing one in place with `gh issue edit <number> --title "..." --body "..."`, adding any missing type label with `--add-label`.

Done when the issue exists, or the existing one is updated, with its labels, every section its type needs is filled, and every acceptance criterion is checkable.

## Template

```markdown
## Problem

## User story

## Steps to reproduce

## Expected and actual

## Proposal

## Acceptance criteria

## Out of scope
```

## Sections

### Problem

What happens today and what it costs, with evidence a reader can check: a `file:line`, an error message, a command's output, a measurement, a link. The fix belongs in Proposal.

### User story

One story: `As a <role> I want <capability> so that <benefit>`. Take the role from `glossary/business.md` (a visitor, a player). The _so that_ names the benefit the role gets, the yardstick the proposal is judged against. A second story is a second issue.

### Steps to reproduce

A numbered list from a fresh start, naming where it runs (local, Preview or Production) and the smallest set of steps that shows the bug.

### Expected and actual

Two lines: **Expected:** what should happen, and **Actual:** what happens, with the observed value or error.

### Proposal

The change at a level a reviewer can size: the behaviour it adds or fixes, and the files or areas it touches when they are known. When a bug's cause is still unknown, write `Cause unknown: diagnose with /diagnosing-bugs first.`

### Acceptance criteria

A `- [ ]` checklist of observable outcomes, each one checkable by running something or reading a value: a command that passes, a page that shows a value, a file that exists. Write outcomes, the state once the work is done, in plain sentences. For an `enhancement`, the OpenSpec change turns them into Gherkin scenarios later.

### Out of scope

What a reader might expect this issue to do and it won't, each item a candidate follow-up issue. Write `None` when nothing is.
