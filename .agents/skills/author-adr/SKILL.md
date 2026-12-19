---
name: author-adr
description: "Use when deciding whether a decision needs an ADR, or writing, editing, or superseding one."
metadata:
  credits:
    skill: architectural-decision-records
    author: Hari Krishnan
    organisation: intent-driven-dev
    url: "https://github.com/intent-driven-dev/intent-driven-template/blob/b5bda460a2180a55fc508fdedc4ef058d95355db/.agents/skills/architectural-decision-records/SKILL.md"
---

An ADR is a **record** of one architectural decision: the decision, the forces behind it, the alternatives it beat and what it costs. A future reader reconstructs why the code is the way it is from it, so it holds known facts only, and it changes only by an in-place edit that keeps the decision or by a new ADR that supersedes it.

The project's **conventions** (where ADRs live, how files are named and numbered, the index to update, the terms to use) live in its ADRs guide, which its agent instructions point to. Read it before step 1, and follow it in every step.

## Steps

1. **Qualify**: apply the three tests in [When a decision needs an ADR](#when-a-decision-needs-an-adr). When one fails, write no ADR, and say which test failed. Done when every test has a verdict.
2. **Relate**: read every accepted ADR in the decision's area. When the decision changes one of them, the change takes the form [Changing an ADR](#changing-an-adr) says. Done when every accepted ADR in the area is read and each is untouched, edited in place or superseded.
3. **Draft**: write the ADR from [`template.md`](template.md), one decision per ADR, with the facts you can point to. Mark a missing fact `Unknown` or ask the user one focused question about it. Done when every section of the template is filled or deliberately left out as its notes allow, and the file name, number, index entry and terms follow the conventions.
4. **Review**: check the ADR against the [Review checklist](#review-checklist) and fix each item that fails. Done when every item holds.

## When a decision needs an ADR

All three tests must hold:

1. **Hard to reverse**: changing your mind later has a meaningful cost.
2. **Surprising without context**: a future reader looking at the code would wonder why it was done this way.
3. **The result of a real trade-off**: there were genuine alternatives, and one was picked for specific reasons.

An easy-to-reverse decision gets reversed instead. An unsurprising one raises no question. One with no real alternative has nothing to record beyond the obvious.

Decisions that typically qualify:

- **Architectural shape**: "We're using a monorepo." "The write model is event-sourced, the read model is projected into Postgres."
- **Integration patterns between contexts**: "Ordering and Billing communicate via domain events, not synchronous HTTP."
- **Technology choices that carry lock-in**: database, message bus, auth provider, deployment target. Only the libraries that would take a quarter to swap out.
- **Boundary and scope decisions**: "Customer data is owned by the Customer context; other contexts reference it by ID only." The explicit no-s are as valuable as the yes-s.
- **Deliberate deviations from the obvious path**: "We're using manual SQL instead of an ORM because X." These stop the next engineer from "fixing" something deliberate.
- **Constraints not visible in the code**: "We can't use AWS because of compliance requirements." "Response times must be under 200ms because of the partner API contract."
- **Non-obvious rejections**: if you considered GraphQL and picked REST for subtle reasons, record it, or someone will suggest GraphQL again in six months.

## Changing an ADR

There are two ways to change an ADR: edit it in place, or supersede it with a new ADR. An ADR is never partially superseded.

| Change | Action |
| --- | --- |
| Wording, typos, links, renamed paths, or added context. The decision stays the same. | Edit in place and bump the `Updated` date. |
| Any part of the decision changes: the choice, its scope, or a key constraint. | Write a new ADR that restates the whole decision. Set the old ADR's status to `Superseded by ADR NNNN` and add `Supersedes: ADR NNNN` to the new one. |

When superseding:

- Change only the old ADR's `Status` and `Updated` lines, and leave its body as it was. Later edits to it fix only broken links and renamed paths, bumping `Updated`.
- Make the new ADR stand on its own: a reader never needs the superseded ADR to know what currently applies.
- When the old ADR bundled several decisions and only one changes, supersede it fully: write a new ADR for the changed decision, and move each decision that still holds into a new ADR of its own.

### Statuses

| Status | Use when |
| --- | --- |
| `Proposed` | Under review |
| `Accepted` | The team committed to the decision |
| `Deprecated` | No longer applies and nothing replaces it |
| `Superseded by ADR NNNN` | Replaced by another ADR |

## Review checklist

- **One decision**: a bundle is split into several ADRs.
- **Context**: names the forces that made the decision necessary: requirements, constraints, quality attributes.
- **Alternatives**: each was a real option, and the reason it lost is stated.
- **Rationale**: tied to the forces in the context, beyond taste.
- **Consequences**: honest, including the downsides and the follow-up work.
- **Facts**: each is known, and each gap is marked `Unknown`.
- **Status**: one of the [statuses](#statuses), with a supersession linked both ways.
- **Lifecycle**: the change took the form [Changing an ADR](#changing-an-adr) says.
