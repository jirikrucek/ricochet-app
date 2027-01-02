## Context

The [proposal](proposal.md) adds **rank** and **points** to the **player overview**. The list comes from `players_sorted(ui_language)`, which returns every **player** with a unique `sort_position` by surname, and PostgREST filters, orders and pages its rows (ADR 0020). The **points** lie in `tournament_results`, one row per **player** and **tournament**. Every **visitor** can already read all three tables.

## Goals / Non-Goals

**Goals:**

- Meet the [player overview spec](specs/players/player-overview/spec.md) with one request per page, as today.
- Keep the frontend that is live today working after the migration.
- Let tests choose the day the ranking is for, so that none fails as time passes.

**Non-Goals:**

- Storing **points** or ranks, or a history of them.
- A ranking other pages can use. The first page that needs one can extract it.

## Decisions

### Components

Lightweight C4 component view.

```mermaid
flowchart TD
    V[Visitor] --> R["/players route: sort, direction, filters, page"]
    subgraph App[Players module]
        R --> PO[player-overview feature]
        PO --> Q[usePlayersPage and fetchPlayersPage]
        PO --> T[PlayerTable]
    end
    Q -->|PostgREST: filter, order, page| F
    subgraph DB[Supabase Postgres]
        F["players_sorted(ui_language, ranking_date)"] --> P[(players)]
        F --> TR[(tournament_results)]
        F --> TO[(tournaments)]
    end
```

- The function ranks all **players** before PostgREST applies a **filter**, so a **filter** can't change a **rank**.
- RLS still applies, because the function runs as its caller.

### The ranking is calculated on each request, in `players_sorted`

The function gains two output fields, `rank` and `points`:

1. Take the **tournaments** that started before the ranking date and have at least one result, and number them per name from the latest.
2. Keep numbers 1 and 2 that started on or after the ranking date minus three years.
3. Sum each **player**'s **points** in those **tournaments**.
4. Rank the **players** that have such a result with `rank()`, which shares a number and skips the next ones. The others get a null `rank` and 0 `points`.

A **player** whose counted results add up to 0 **points** still has a **rank**: they took part.

- Calculating in the client was rejected: **points** are a trusted rule (ADR 0018), and the client holds only one page.
- A materialized view or stored totals were rejected: the ranking changes with the date as well as with the data, so both would need a daily refresh. The list has about a hundred **players** and the **tournaments** a few hundred results.
- A separate ranking function was rejected for now: only this list needs it.

### The ranking date is a parameter with a default

`players_sorted(ui_language text, ranking_date date default <today in UTC>)`. The app never passes the date. Integration tests pass it to check the exact limits, and the player E2E tests add it to the app's own request, so the **seed data** can keep fixed dates.

- Without it, the tests would start failing in 2028, when the seeded results turn three years old.
- **Seed data** with dates relative to today was rejected: the tournament tests name fixed months.
- Replacing a "today" function in the seed was rejected: the tests would then never run what Production runs.
- Anyone can call the function with another date. The results are public, so this shows nothing new.

The old function is dropped and the new one created in the same migration, because PostgREST can't choose between two functions that both accept only `ui_language`. The type `player_sorted` keeps its fields and gains `rank` and `points`, so the live frontend's request gives the same answer as before.

### PostgREST orders by rank, then by surname position

| Sorted by | Order clause |
| --- | --- |
| rank ascending, points descending | `rank` ascending, nulls last, then `sort_position` ascending |
| rank descending, points ascending | `rank` descending, nulls last, then `sort_position` ascending |
| surname | `sort_position` in the chosen direction |

More **points** always mean a better **rank**, so both columns use one order clause. `sort_position` is unique, so the order is total.

- A position per order, as `tournaments_sorted` has, was rejected: PostgREST can express this order, including nulls last, so ADR 0020 asks for no position. Reversing one position would also put **players** without a **rank** first.

### Search params

`sort` is `rank`, `surname` or `points`, and `direction` is `asc` or `desc`, as on the **tournament overview**. The defaults are `rank` and `asc`, and the route strips them. An older `sort=desc` is an unknown column and falls back to the default.

- Keeping `sort=asc|desc` and adding a `column` param was rejected: the two overviews would then use the same word for different things.

### The table on a phone

At 320px the table is 288px wide. Below the `tablet` breakpoint the First name column is not displayed, and the Surname cell shows the first name on a second line. Each width displays only one of the two, so a screen reader reads the name once. The **nationality** heading is visually hidden on a phone, as in the **tournament results** table.

### The missing rank

The cell shows an en dash hidden from assistive technology, and "No rank" as visually hidden text, since screen readers often skip a lone dash.

## Risks / Trade-offs

- [The function replaces one the live frontend calls] → The new one accepts the same request, an integration test sends exactly that request, and the drop and the create are one transaction.
- [Each request ranks the whole list] → ADR 0020 accepts this cost for lists of this size. The number of results per **player** is small, and indexes on both keys exist.
- [The day changes at midnight UTC, one or two hours after Central Europe] → A **tournament** counts from the day after it starts, usually before its results are loaded, so nobody notices.
- [An open page keeps a ranking for up to 5 minutes] → The same cache time as every other list.
- [A **tournament** renamed between years counts as two names] → The rule counts by name. Whoever loads the data keeps names the same.

## Migration Plan

1. One pull request carries the migration and the frontend. Preview gets the migration once the checks pass, and Production on merge, before the new frontend.
2. No data to load: the owner confirmed the results are in Production.
3. To roll back, revert the Vercel deployment. The earlier frontend works with the new function.

## Open Questions

None.
