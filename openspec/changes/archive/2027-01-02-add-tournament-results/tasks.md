E2E tests go to `tests/e2e/tournaments/`. Each is titled with its scenario, inside a `describe` titled with its requirement. From slice 2 on, the tests are written first and seen to fail.

## 1. Prefactor: share the surname function

- [x] 1.1 Move `formatSurname` and its unit test to `src/shared/domain/utils/`, and let it take any object with the three surname parts. No behavior changes: the existing tests pass with only their imports and mock data adapted.
- [x] 1.2 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 2. See the results of a tournament

- [x] 2.1 Add made-up results for "Amber Open" of 2025 and 2026 to `supabase/seed.sql`, inserted out of order, and check the facts the scenarios rely on in the seed integration test. Correct the comment in `tournamentResults.integration.test.ts` that says the seed has none.
- [x] 2.2 Write the failing unit tests: the row mapper with a **place** of 0, negative **points**, an unknown **country code** and missing surname parts, and the HTTP status on a failed request's error.
- [x] 2.3 Write the failing integration test of `fetchTournamentResults`: one **tournament**'s results in order, and none for a **tournament** without them.
- [x] 2.4 Write the failing E2E tests of "Tournament detail page shows the tournament results", "Tournament results fit a phone", "Tournament results show nationality as a flag", "Tournament without results says so" and "Tournament results are translated into every supported UI language".
- [x] 2.5 Build it: the domain type, `fetchTournamentResults`, `useTournamentResults`, the table, and the results with their empty state on the page. Translate its text into the six languages.
- [x] 2.6 Update **tournament detail page** in `glossary/business.md`.
- [x] 2.7 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 3. Keep the page when the results load or fail

- [x] 3.1 Write the failing E2E tests of "Tournament results load and fail on their own".
- [x] 3.2 Show the loading state, and the error with Retry, in place of the results.
- [x] 3.3 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 4. Final checks

- [x] 4.1 Look at the page in a browser at 320px and 1000px, in English and Hungarian.
- [x] 4.2 Run `openspec validate add-tournament-results --type change --strict` and `npm run spec:coverage`.
- [x] 4.3 Raise `BUDGET_BYTES` in `checks/bundleSize.ts` to 230,000, and see `npm run bundle:check` pass on a fresh build.
