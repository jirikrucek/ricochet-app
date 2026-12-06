# ADR 0032: Shareable View State Lives in Route Search Params

- Status: Accepted
- Created: 2026-12-06
- Updated: 2026-12-06
- Supersedes: ADR 0002

## Context

Screens such as the **player overview** have a view: the applied filters, the sort and the page. A **visitor** should be able to share a view by its link.

ADR 0002 bundled this decision with six others. One of them, the seam between the UI and the backend, changed (ADR 0017), so ADR 0002 is superseded and each of its decisions that still needs an ADR has its own. This ADR restates the URL-state decision, which is unchanged.

## Decision

Keep filters, sort, page, tabs and other shareable screen state in route search params, typed and validated by the route ([ADR 0030](ADR0030-route-with-tanstack-router-file-based-routes.md)).

## Alternatives Considered

- Unknown: no alternatives were recorded when this decision was made.

## Consequences

- Positive: every view has a URL that can be shared.
- Negative: anyone can edit the URL, so each search param needs validation with a fallback for a bad value.
