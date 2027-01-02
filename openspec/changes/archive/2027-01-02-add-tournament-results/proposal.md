## Why

The **tournament detail page** shows when and where a **tournament** takes place, but not who played or how they finished. The **tournament results** are stored since #800, and no page shows them.

## What Changes

- Add the **tournament results** to the **tournament detail page**, below the dates, **venue** and **host country**: a table with the **place**, name, **nationality** and **points** of every **player** who has a result in the **tournament**, ordered by **place** from the winner down.
- Show all results at once, without paging, sorting or **filters**.
- Say "No results yet" for a **tournament** without stored results.
- Let the results load and fail on their own, with a Retry action, so the rest of the page stays visible.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tournaments/tournament-detail-page`: also shows the **tournament results**, with their loading, error and empty states, in every supported UI language.

## Below the Spec

1. **Retry**: a results request that fails with HTTP 503 is retried. Proven by a unit test in `fetchTournamentResults.unit.test.ts` that the error carries the HTTP status, and by the query client's own test that it retries a 503.
2. **Checked data**: a stored row that doesn't fit, such as a **place** of 0 or a **country code** the app doesn't know, is refused instead of rendered. Proven by `toTournamentResult.unit.test.ts`.

## Impact

- **App**: a second request on the **tournament detail page**, a table in the tournaments **module**, and the six locale files. The function that puts a surname together moves from the players **module** to **shared code**, because both now need it.
- **Database**: no migration. Every **visitor** can already read the results.
- **Seed data**: made-up results for the two editions of "Amber Open". Every other **tournament** stays without results.
- **Glossary**: the definition of **tournament detail page** gains the results.
- **Dependencies**: none added.
- **First-load size**: the budget for the gzipped JavaScript of the first page rises from 220,000 to 230,000 bytes ([design](design.md)).

## Out of Scope

1. A **player**'s **sex** in the results.
2. Sorting by another column, **filters** and search in the results.
3. A page of one **player** with their results, and links to it.
4. A ranking across **tournaments**, and calculating **points** from a **place**.
5. Adding or editing results in the app.
6. Loading only the texts of the **visitor**'s language, which wins the bytes back: [issue #805](https://github.com/jirikrucek/ricochet-app/issues/805).

## Traceability

[Issue #802](https://github.com/jirikrucek/ricochet-app/issues/802). In the planning session the owner chose the **nationality** column, one table without pages, the message for a **tournament** without results, and the error that leaves the rest of the page visible. The issue leaves two details open, decided here: a name reads first name first, and on a phone the **nationality** column's heading is read only by screen readers ([design](design.md)). During implementation the owner chose to raise the first-load budget.
