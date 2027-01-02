E2E tests go to `tests/e2e/players/`. Each is titled with its scenario, inside a `describe` titled with its requirement. In every slice the tests are written first and seen to fail.

## 1. Give every tournament a series

No page shows a series, so this slice is verified by the database tests and by the **tournament** pages working as before.

- [x] 1.1 Write the failing integration tests in `tournamentSeries.integration.test.ts`: a missing series, an unknown one, a blank and a repeated series name are refused, and `anon` can't read or write the table. Extend the allowlists in `src/db/rowLevelSecurity.integration.test.ts` by `tournaments.series_id`.
- [x] 1.2 Write the migration that adds `tournament_series`, links the stored **tournaments** by name, and makes `series_id` required. Regenerate the database types.
- [x] 1.3 Give every **tournament** in `supabase/seed.sql` its series, and adapt the existing tests that insert a **tournament**.
- [x] 1.4 Run the migration's linking statements on made-up **tournaments** in a local transaction that is rolled back: two of one name share a series, and each other name has its own.
- [x] 1.5 Add **tournament series** to `glossary/business.md`.
- [x] 1.6 Update `20270101_tournaments.sql` in `supabase/data/preview/scripts/` of the main checkout to set the series. Check its statements with made-up rows in a local transaction that is rolled back, run twice. Never load it into a local database.
- [x] 1.7 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 2. See rank and points of every player

- [ ] 2.1 Extend `supabase/seed.sql`: turn the two "Rowan Open" rows into "Willow Open" of 2024-08-31 (GB, with results) and of 2026-10-10 (GB, without results), rename "Willow Open" of August 2026 to "Willow Ricochet Open", keep all four in the series Willow Open, and add made-up results for those of 2024, 2025 and August 2026, so that the third and fourth best **players** have equal **points**. Keep 30 **tournaments**. Check the facts the scenarios rely on in the seed integration tests.
- [ ] 2.2 Write the failing integration tests in `playerRanking.integration.test.ts`, each with its own ranking date: the sum, the limits of today and three years, the two latest of a series, differently named **tournaments** of one series, a missed edition, a started edition without results, shared and skipped ranks, a **player** without a **rank**, and the request of the live frontend. Extend `access.integration.test.ts` for the new signature.
- [ ] 2.3 Write the failing unit tests: `toPlayer` with a **rank**, without one, with a **rank** of 0 and with negative **points**, and `PlayerTable` with the column order and "No rank".
- [ ] 2.4 Let the player E2E helpers add a fixed `ranking_date` to the app's request, and write the failing E2E tests of "Points come from recent tournaments", "Players are ranked by points", "Names share one column on a narrow screen" and "Player overview lists every player in a table". Add the new headers to the translation test.
- [ ] 2.5 Write the migration that extends `player_sorted` and replaces `players_sorted`, with its grants. Regenerate the database types.
- [ ] 2.6 Add **rank** and **points** to the **domain type**, the selected columns, the mapper and the table, with the joined name on a phone. Translate the new text into the six languages.
- [ ] 2.7 Add **rank** to `glossary/business.md`, and update **player overview** and **points** there.
- [ ] 2.8 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 3. Sort by rank, points or surname, by rank by default

- [ ] 3.1 Write the failing tests: unit for the search schema with an older `sort=desc`, and for the order clause of each sort; integration for the whole order of each sort across pages.
- [ ] 3.2 Write the failing E2E tests of "Players are listed by rank by default", "Visitor can sort players by surname", "Column headers sort the players and announce the direction", "Changing the view returns to the first page" and "The view is kept in the URL". Adapt the other player tests that rely on the surname order.
- [ ] 3.3 Add `sort` and `direction` to the search schema and the request, and make the three headers sortable.
- [ ] 3.4 Update the Purpose of the **player overview** spec in `openspec/specs/players/player-overview/spec.md`, which a delta can't change, and the "sortable by" part of its glossary entry.
- [ ] 3.5 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 4. Final checks

- [ ] 4.1 Look at the page in a browser at 320px and 1000px, in English and Hungarian, in each sort.
- [ ] 4.2 Run `openspec validate add-player-ranking --type change --strict`, `npm run spec:coverage` and `npm run bundle:check`.
