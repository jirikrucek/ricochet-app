---
name: issue
description: "Use when creating an issue or rewriting its body."
---

Write the issue so a reader who knows only the repo can tell why it matters, what changes, and when it is done.

## Steps

1. **Kind**: decide what the issue is: a **feature** (new or changed behaviour for the product's users), a **bug** (the product behaves wrongly), or a **chore** (anything else: tooling, dependencies, docs, agent setup).
2. **Title**: an imperative sentence naming the change, like a commit subject without its type prefix: `Fix the contrast of the error page's retry button`.
3. **Body**: fill the template below, in its order. Keep **User story** only for a feature, and **Steps to reproduce** and **Expected and actual** only for a bug. Use the project's domain terms, and keep prose brief.
4. **Publish**: create a new issue in the project's issue tracker with the labels its conventions require, or update the existing one in place, keeping its number and comments.

Done when the issue is published, new or updated in place, every section its kind needs is filled, and every acceptance criterion is checkable.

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

One story: `As a <role> I want <capability> so that <benefit>`. Name the role with the project's domain term for that kind of person. The _so that_ names the benefit the role gets, the yardstick the proposal is judged against. A second story is a second issue.

### Steps to reproduce

A numbered list from a fresh start, naming the environment it runs in and the smallest set of steps that shows the bug.

### Expected and actual

Two lines: **Expected:** what should happen, and **Actual:** what happens, with the observed value or error.

### Proposal

The change at a level a reviewer can size: the behaviour it adds or fixes, and the files or areas it touches when they are known. When a bug's cause is still unknown, write `Cause unknown: diagnose first.`

### Acceptance criteria

A `- [ ]` checklist of observable outcomes, each one checkable by running something or reading a value: a command that passes, a page that shows a value, a file that exists. Write outcomes, the state once the work is done, in plain sentences.

### Out of scope

What a reader might expect this issue to do and it won't, each item a candidate follow-up issue. Write `None` when nothing is.
