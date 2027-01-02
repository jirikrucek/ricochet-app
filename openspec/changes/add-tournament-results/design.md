## Context

The [proposal](proposal.md) adds the **tournament results** to the **tournament detail page**. The `tournament_results` table holds one row per **player** and **tournament**, every **visitor** can read it, and its foreign keys lead to `players` and `tournaments`. The page loads one **tournament** with `useTournament`.

## Goals / Non-Goals

**Goals:**

- Meet the [tournament detail page spec](specs/tournaments/tournament-detail-page/spec.md) without a migration.
- Keep the **tournament**'s own facts independent of its results.

**Non-Goals:**

- A results table that other pages can use.
- Any change to the stored results.

## Decisions

### Components

Lightweight C4 component view.

```mermaid
flowchart TD
    V[Visitor] --> TD
    subgraph App[Tournaments module]
        TD[tournament-detail feature] --> Q1[useTournament and fetchTournament]
        TD --> Q2[useTournamentResults and fetchTournamentResults]
        TD --> UI[TournamentResultTable]
    end
    UI --> F[formatSurname in shared code]
    Q1 -->|PostgREST, one row by id| T[(tournaments)]
    Q2 -->|PostgREST, rows of one tournament by place| R[(tournament_results)]
    R -->|foreign key| P[(players)]
```

- The **module** reads the **players**' names through the foreign key and never imports the players **module**.
- RLS already lets every **visitor** read all three tables.

### One request for the results, with the players embedded

`fetchTournamentResults(id)` selects the **place** and **points** of one **tournament**, embeds each **player**'s name and **nationality**, and orders by **place** in the database.

- A database view or function was rejected: PostgREST can express the query, so it would only add a migration.
- Embedding the results in the **tournament**'s own request was rejected: one failure would then hide the whole page.

### No paging

ADR 0020 pages a list that can grow. The results of one **tournament** are a closed set: once it has been played, no **player** joins it. The largest one stored has 43 rows, far below the 1000 rows PostgREST returns at most. The order still comes from the backend.

### Both requests start together

The **feature** calls both hooks at once, so the results don't wait for the **tournament**. The results show only under a loaded **tournament**. An address without a **tournament** then costs one extra request that returns no rows, which is cheaper than a second round trip on every visit.

### A type of its own for a result

`TournamentResult` holds the **place**, the **points**, and the **player**'s number, name parts and **nationality**. It has no **sex**, which the page doesn't show. ADR 0016 gives each **module** its own view of a **player**.

### The surname function becomes shared code

`formatSurname` moves from the players **module** to `src/shared/domain/utils/`, because a second **module** needs it, and takes any object with the three surname parts. Copying it was rejected: two copies of the rule for a prefix and a suffix could drift.

### Four columns on a phone

At 320px the table is 288px wide. Four visible headings would leave about 60px for the name. Below the `tablet` breakpoint the **nationality** column is therefore only as wide as its flag needs, and its heading is hidden visually but still read by screen readers. The flag keeps its accessible name and its tooltip.

- Leaving the table to scroll sideways inside its container was rejected: the **points** would be cut off.
- Putting the flag into the Player column was rejected: the issue asks for a column of its own.

### The first-load budget rises to 230,000 bytes

With this change the first page loads 220,298 bytes of JavaScript, 298 over the budget of 220,000. `main` already loads 219,962. Leaving out every new text would still be 4 bytes over, so nothing in this change can meet the old budget. The owner chose to raise it, and [issue #805](https://github.com/jirikrucek/ricochet-app/issues/805) wins the bytes back.

- Loading only the **visitor**'s language first, before this change, was rejected by the owner: it changes how the app starts, and the results would wait for it.

### What is reused

The error state is `ListLoadError`, the loading state `ListTableSkeleton`, and the flag `CountryFlag`, as on the **player overview**.

## Risks / Trade-offs

- [The page has no results in Production until a person loads them] → It says "No results yet" until then.
- [A **tournament** that is over but not loaded yet says the same as one that hasn't taken place] → Accepted by the owner. The message is true for both.
- [A correction of stored results stays unseen for up to 5 minutes in an open page] → The same cache time as every other query of the **module**.

## Migration Plan

No migration. A person loads the results into Production with the script of #800. To roll back, revert the Vercel deployment.

## Open Questions

None.
