# ADR 0041: Render Sortable Tables Without a Table Library

- Status: Accepted
- Created: 2027-01-02
- Updated: 2027-01-02
- Supersedes: ADR 0019

## Context

ADR 0019 rendered tables without a library while a table had one sortable column, and asked to revisit that when a table gets several. The **player overview** now sorts by **rank**, surname and **points** ([issue #810](https://github.com/jirikrucek/ricochet-app/issues/810)), and the **tournament overview** already sorts by name and date.

Two facts decide how much a library could take over:

- The backend filters, sorts and pages every list that can grow (ADR 0020), and the view lives in route search params (ADR 0032).
- A list is sorted by one column at a time. What each table adds for it is a header that shows the direction, which both share (`src/shared/ui/SortableColumnHeader.tsx`), and a few lines that turn a click into the next sort.

## Decision

Render tables with Shadcn `table` markup (`src/ui/table`) and no table library, also when several columns can be sorted one at a time. View state (sort, **filters**, page) lives in route search params, as ADR 0032 requires.

Generic helpers that carry no business meaning go in the **module**'s `ui/`, and move to `src/shared/ui/` when another **module**'s table needs them.

Revisit this decision when any of these appears:

- sorting by several columns at once,
- columns the **visitor** can hide, resize or reorder,
- row selection,
- several complex tables, so that the hand-written logic starts repeating across **modules**.

## Alternatives Considered

- TanStack Table (headless). Rejected: with filtering, sorting and paging in the backend, only the sort state would be left for it, and that state would have to be synced both ways with the URL search params.

## Consequences

- Positive: no extra dependency, and no second state model to sync with the URL.
- Negative: sorting by several columns at once, column visibility and row selection would have to be built by hand. Any of them is a trigger to revisit this ADR rather than to extend the hand-written code.
- Follow-up: when a revisit trigger appears, record the outcome in a new ADR that supersedes this one.
