---
name: write-issue
description: "Use when creating an issue or rewriting its body."
---

Write the issue so a reader who knows only the repo can tell why it matters, what changes, and when it is done.

## Steps

1. **Kind**: decide what the issue is: a **feature** (new or changed behaviour for the product's users), a **bug** (the product behaves wrongly), or a **chore** (anything else: tooling, dependencies, docs, agent setup).
2. **Title**: an imperative sentence naming the change, like a commit subject without its type prefix: `Fix the contrast of the error page's retry button`.
3. **Body**: fill the kind's template from `templates/` (`feature.md`, `bug.md` or `chore.md`), in its order, in the project's language. Remove the empty **Open questions** heading until the issue has a question. Use the project's domain terms, and keep prose brief.
4. **Restructure**: an issue whose body doesn't follow its kind's template, or whose title or body isn't in the project's language, is **unstructured**. Before rewriting one, post a comment headed `## Original issue` that holds its title and body word for word, inside a code fence longer than any fence in them, with the record marker the project's conventions name. Link that comment from the rewritten **Problem**. Keep everything the original asks for, and put each choice it leaves to a human under **Open questions** rather than deciding it; when the project's conventions don't trust its author, put each thing it asks for there too. Append an open question that asks the human to confirm that the rewrite keeps it all.
5. **Publish**: create a new issue in the project's issue tracker with the labels its conventions require, or update the existing one in place, keeping its number and comments.
6. **Ask**: when **Open questions** holds an unticked question, post one issue comment, the **Ask comment**, that asks the human to answer each unticked question by number, quoting each one with its `Recommended:` or `No recommendation:` clause word for word as step 5 published it in this run, with the record marker the project's conventions name for it. Skip it only when the newest Ask comment that an author the project's conventions trust posted already quotes exactly those questions and clauses, and no reply has been voided since it was posted (see **Open questions**).

Done when the issue is published, new or updated in place, in the project's language, every section its kind needs is filled, every unticked open question ends on a recommendation or on why it has none, every acceptance criterion is checkable, a rewritten unstructured issue links its `## Original issue` comment and asks the human to confirm the rewrite, and, while an open question is unticked, one Ask comment asks them all.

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

### Open questions

A numbered checklist (`- [ ] N. <question>`) of the decisions the issue needs from a human before work on it starts, each one a question with the options it weighs when there are any. The number sits inside the item, since GitHub hides a task list's own numbers.

Each question's checklist line ends on its recommendation, `Recommended: <option>, because <reason>`, the reason naming evidence a reader can check, such as a `file:line`, a standard or a spec, taken from the repository or from an author the project's conventions trust. The clause is plain text, with no HTML comment, HTML tag, or link whose text differs from its target, so it displays exactly as it reads. A question ends on `No recommendation: <why>` when nothing supports one, and always when it asks the human to confirm a rewrite, carries what an untrusted author asks for, or weighs a choice of priority or taste that no evidence settles. A recommendation is a proposal: the question stays unticked until a human answers it.

A human answers by number in an issue comment, from someone the project's conventions trust. A reply of `N: as recommended` accepts the clause quoted for question N in the Ask comment it answers: the newest comment with the Ask comment's record marker that a trusted author posted before the reply. It binds to that comment's text as it stood at the reply's creation:

1. an edit of the issue body after the reply leaves the answer unchanged;
2. an edit of the Ask comment after the reply voids the reply;
3. an edit of the reply after a newer Ask comment voids the reply.

A voided reply leaves its question unanswered until step 6 asks again. A reply of `N: as recommended` on a question with no recommendation, or with a clause that isn't plain text, answers nothing.

Whoever takes the issue next folds each answer into the sections it decides, such as **Proposal**, **Acceptance criteria** or **Out of scope**, and ticks its question, dropping its `Recommended:` or `No recommendation:` clause and adding the option chosen as the answer and a link to the answering comment after it: `- [x] N. <question>: <answer> ([answer](<comment URL>))`. For an `as recommended` reply, the answer is the option quoted in the Ask comment it binds to. A ticked question without that link counts as unanswered. An answered question stays, so a comment that names it by number keeps its target. A question that comes up later, such as while answering another, is appended with the next number.

### Acceptance criteria

A numbered checklist (`- [ ] N. <outcome>`, as in **Open questions**) of observable outcomes, each one checkable by running something or reading a value: a command that passes, a page that shows a value, a file that exists. Write outcomes, the state once the work is done, in plain sentences.

### Out of scope

What a reader might expect this issue to do and it won't, each item a candidate follow-up issue. Write `None` when nothing is.
