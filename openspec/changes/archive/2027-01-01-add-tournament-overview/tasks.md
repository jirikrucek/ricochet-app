E2E tests go to `tests/e2e/tournaments/`. Each is titled with its scenario, inside a `describe` titled with its requirement. In every slice the tests are written first and seen to fail.

## 1. Prefactor: move the list parts to shared code

- [x] 1.1 Move the domain parts to `src/shared/domain/`: `countryCodes` with its schema and type, and the sort directions, `all`, `orAll`, the page param, the page result type and `isSameViewIgnoringPage`, generic over the view. Move their unit tests along.
- [x] 1.2 Move `withStatus` and `FetchOptions` to `src/shared/data-access/api/`, and extract the paging of `fetchPlayersPage` into `fetchListPage` there.
- [x] 1.3 Move the UI parts to `src/shared/ui/`: `list-filters/`, `ListPagination`, `pageRange`, `CountryFlag`, `SortableColumnHeader`, `ListTableSkeleton`, `ListLoadError`, `countryFilterOptions` and the three hooks of the **player overview**, free of any route or **player** type.
- [x] 1.4 Move the strings to `listPagination.*`, `listFilters.all`, `listLoadError.retry` and `countries.*` in the six locale files.
- [x] 1.5 Update the docs that name a moved file: the List Filters Standard, the Design System Standard, the Project Structure Standard, the Testing Guide and the Deployment Guide.
- [x] 1.6 Move the E2E helpers both overviews use to `tests/e2e/listOverview.ts`. Run the unit, integration and player E2E tests. Only import paths and renamed keys may have changed in them.
- [x] 1.7 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 2. One enum for country codes

- [x] 2.1 Write the failing tests: `constraints.integration.test.ts` of **players** expects the enum to refuse an unknown code, and a unit test in `src/shared/data-access/api/` compares `countryCodes` with the generated types.
- [x] 2.2 Write the migration that creates `public.country_code` and converts `players.nationality`, `player_sorted` and `player_nationalities`, keeping the view's options and grants. Regenerate the database types.
- [x] 2.3 Verify that the **player overview** still lists, filters and sorts: run its integration and E2E tests.
- [x] 2.4 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 3. List tournaments, newest first

- [x] 3.1 Add fictional **tournaments** to `supabase/seed.sql`, 30 in all with the cases the scenarios name, and a seed integration test for those facts.
- [x] 3.2 Write the failing integration tests: access, constraints, and `fetchTournamentsPage` in the default order. Extend the allowlists in `src/db/rowLevelSecurity.integration.test.ts`.
- [x] 3.3 Write the failing unit tests: the month format in each language and across months, the row mapper, and the HTTP status on a failed request's error, which the query client's retry policy reads.
- [x] 3.4 Write the failing E2E tests of "Tournament overview lists every tournament in a table", "Host country is shown as a flag with a localized country name", "Tournaments are sorted by date, newest first, by default", "Tournament overview shows loading, error, and empty states" except the no-match scenario, and "Tournament overview is translated into every supported UI language".
- [x] 3.5 Write the migration that adds `tournaments`, `tournaments_sorted` and `tournament_host_countries` with RLS, policies and grants. Regenerate the database types.
- [x] 3.6 Build the **module**: domain types, `data-access`, the table, and the feature with its states. Render it from the `/tournaments` route and translate its text into the six languages.
- [x] 3.7 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 4. Sort by name or date

- [x] 4.1 Write the failing tests: E2E for "Visitor can sort tournaments by name or date" and "Tournament names sort by the rules of the UI language", integration for both positions in both directions and in Czech, and unit for the search schema.
- [x] 4.2 Add `sort` and `direction` to the search schema and the request, and make both headers sortable.
- [x] 4.3 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 5. Filter by host country

- [x] 5.1 Write the failing tests: E2E for "Visitor can filter tournaments by host country" and "No tournaments match the filter", and integration for the filtered page and the offered countries.
- [x] 5.2 Add `country` to the search schema and the request, and show the **filters panel** and the chip.
- [x] 5.3 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 6. Page through the list and keep the view in the URL

- [x] 6.1 Write the failing E2E tests of "Tournament overview is paginated with a fixed page size", "Changing the tournament view returns to the first page", "Tournament view changes keep the visitor oriented" and "The tournament view is kept in the URL".
- [x] 6.2 Add `page` to the search schema, show the pagination, and connect the orientation hooks and the canonical page.
- [x] 6.3 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 7. Production data and final checks

- [x] 7.1 Write the idempotent script in `supabase/data/preview/scripts/` of the main checkout. Never load it into a local database. Check its statement there with made-up rows in a transaction that is rolled back, run twice, and count its rows by reading it.
- [x] 7.2 Look at the page in a browser at 320px and 1000px, in English and Czech.
- [x] 7.3 Run `openspec validate add-tournament-overview --type change --strict` and `npm run spec:coverage`.
