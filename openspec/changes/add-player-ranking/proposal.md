## Why

The **player overview** lists names only, so a **visitor** can't see who the best **players** are. The **tournament results** have been stored since [#800](https://github.com/jirikrucek/ricochet-app/issues/800), but they appear one **tournament** at a time.

## What Changes

- Add the **points** of each **player** and their **rank** to the **player overview**. The columns read Rank, Surname, First name, Nationality, Points.
- Count only recent **tournaments**: those that started before today and no more than three years ago, and of each name only the two latest that have results.
- Rank all **players** by their **points**. Equal **points** share a **rank**, and the ranks after them are skipped. A **player** without a counted result has no **rank** and 0 **points**.
- List the **players** by **rank** by default, instead of by surname.
- Let the **visitor** sort by **rank**, **points** or surname, in both directions.
- On a phone, show the first name below the surname in one column, so names don't break in the middle.
- **BREAKING**: the URL names the sorted column in `sort` and the direction in `direction`. An older link with `sort=desc` opens the default order.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `players/player-overview`: shows **rank** and **points**, says how both are calculated, sorts by three columns with **rank** as the default, and joins the two name columns on a phone.

## Below the Spec

1. **Exact date limits**: a **tournament** that started today or later doesn't count, one that started yesterday does, one that started exactly three years ago does, and one a day older doesn't. A **visitor** can't tell these days apart on the page. Proven by `playerRanking.integration.test.ts` in `src/modules/players/data-access/api/`, which asks for the ranking of chosen dates.
2. **Order of a whole view**: no **player** moves between pages in any sort. Proven by `fetchPlayersPage.integration.test.ts`.
3. **Access**: `anon` and `authenticated` can run the changed function, and nobody else. Proven by `access.integration.test.ts` of the **module** and `src/db/rowLevelSecurity.integration.test.ts`.
4. **Live frontend**: the function still answers a request that names only the UI language and orders by `sort_position`. Proven by `playerRanking.integration.test.ts`.
5. **Checked data**: a row with a **rank** of 0 or negative **points** is refused instead of rendered. Proven by `toPlayer.unit.test.ts`.

## Impact

- **Database**: one migration replaces `players_sorted` and adds two fields to what it returns. No table changes.
- **App**: the players **module** and the six locale files.
- **Seed data**: more made-up results, and two **tournaments** become further editions of an existing one. There are still 30.
- **Glossary**: **rank** is new, and **player overview** and **points** are updated.
- **Production data**: none to load. The owner confirmed on 2027-01-02 that the results of #800 are in Production.
- **Dependencies**: none added.

## Out of Scope

1. Showing which **tournaments** a **player**'s **points** come from, and a page of one **player**.
2. Separate rankings by **sex** or **nationality**.
3. The ranking on an earlier date, and changes in **rank** over time.
4. Averages, and the number of **tournaments** played.
5. Calculating **points** from a **place**, and adding or editing results in the app.

## Traceability

[Issue #810](https://github.com/jirikrucek/ricochet-app/issues/810). In the planning session the owner chose shared ranks with a skip, no **rank** for a **player** without a counted result, one **rank** whatever the **filters**, a new edition that counts only once it has results, the column order, the joined names on a phone, and the most **points** first when sorting by **points**.
