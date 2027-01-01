## Why

The top nav offers Tournaments, but the page shows only its heading. A **visitor** can't find out which **tournaments** take place, when, or in which country. The owner has nine **tournaments** from 2025 and 2026 ready to load.

## What Changes

- Turn `/tournaments` into the **tournament overview**: a table with each **tournament**'s name, month and **host country**.
- Sort it by name or date in either direction. By default the newest **tournament** comes first.
- Filter it by **host country** in the same **filters panel** as the **player overview**.
- Page it, keep the view in the URL, and show loading, error, empty and no-match states, as on the **player overview**.
- Store each **tournament**'s exact dates and its **venue** too, so the detail page ([#786](https://github.com/jirikrucek/ricochet-app/issues/786)) needs no second data load.
- Store a **player**'s **nationality** and a **tournament**'s **host country** as one shared **country code** enum in the database.
- Move what both overviews use to **shared code**, the helpers that let a failed request be retried included ([#316](https://github.com/jirikrucek/ricochet-app/issues/316) keeps the rest). The **player overview** keeps its behavior.

## Capabilities

### New Capabilities

- `tournaments/tournament-overview`: lists, sorts, filters and pages **tournaments** at `/tournaments`.

The spec covers what is particular to **tournaments**, and one or two scenarios for each behavior both overviews share: filters, pagination, URL and page states. The fine details of the shared parts, such as the popover and the sheet, keyboard use and the page range, stay specified in `players/player-overview` and proven by its E2E tests and the unit tests of the shared components. The owner chose this split while planning.

### Modified Capabilities

None. The **player overview** keeps every requirement, and the navigation spec already covers reaching the page.

## Below the Spec

1. **Access**: `anon` and `authenticated` can read **tournaments** and can't write them. Proven by `src/modules/tournaments/data-access/api/access.integration.test.ts` and the allowlists in `src/db/rowLevelSecurity.integration.test.ts`.
2. **Integrity**: a **tournament** that ends before it starts, has a blank name or **venue**, a map link that isn't `https`, or the name and start date of an existing one is refused, and so is an unknown **country code** in either table. Proven by `constraints.integration.test.ts` in each **module**'s `data-access/api/`.
3. **Retry**: a **tournament** request that fails with HTTP 503 is retried. Proven by a unit test that a failed **tournament** request throws an error with its HTTP status, and by the query client's own test that it retries a 503.
4. **One list of country codes**: the app's list equals the database enum. Proven by a unit test in `src/shared/data-access/api/` that compares it with the generated database types.
5. **Order of a whole view**: each sort gives every row a unique position, so no **tournament** moves between pages. Proven by `fetchTournamentsPage.integration.test.ts`.

## Impact

- **Database**: one migration converts `players.nationality` to the enum, and another adds `tournaments`, its sorted function and its host country view. Both work with the frontend that is live today.
- **App**: a new `src/modules/tournaments/`, moves from `src/modules/players/` to `src/shared/`, the `/tournaments` route, and the six locale files.
- **Seed data and tests**: fictional **tournaments** in `supabase/seed.sql`, and new unit, integration and E2E tests.
- **Data**: a script in the gitignored `supabase/data/preview/scripts/` of the main checkout, which a person runs on Preview, then copies and runs on Production. Until then the page shows its empty state.
- **Dependencies**: none added.

## Out of Scope

1. The detail page with the exact dates and the **venue** ([#786](https://github.com/jirikrucek/ricochet-app/issues/786)).
2. Results, draws, and which **players** took part.
3. Adding or editing **tournaments** in the app.
4. Filters other than **host country**.
5. What the home page shows.
6. Countries beyond the seven the app supports.
7. The Sentry error and tag changes of [#316](https://github.com/jirikrucek/ricochet-app/issues/316).

## Traceability

[Issue #785](https://github.com/jirikrucek/ricochet-app/issues/785) and the [owner's answers](https://github.com/jirikrucek/ricochet-app/issues/785#issuecomment-8283739252). In the planning session the owner also chose the split of the spec above, the newest edition first when names are equal from A to Z, and "Country" as the label of the column and the filter.
