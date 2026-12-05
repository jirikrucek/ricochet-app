## 1. Slice: a failed query is reported to Sentry, proven below the spec

- [x] 1.1 Write `src/lib/queryClient.unit.test.ts` (the `unit` project, Node): mock `./sentry` with a `captureException` spy, fetch a query that rejects through `queryClient` with `retry: false`, and expect `captureException` to have been called with the query's error and `{ extra: { queryKey } }`. Confirm it passes on today's code, then remove the `QueryCache` `onError` handler temporarily, confirm the test fails, and restore it.
- [x] 1.2 In `tests/e2e/players/states.spec.ts`, take the Sentry envelope check out of "Fetching fails": drop the `sentryEnvelopes` helper and its poll, and keep `allowSentryReports(FAILED_PLAYERS_QUERY)`. Drop the `Request` import if nothing else uses it.
- [x] 1.3 Run the E2E tests of `tests/e2e/players/states.spec.ts` and confirm they pass.
- [x] 1.4 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 2. Slice: the menu button's touch target, proven below the spec

- [x] 2.1 Write `tests/e2e/internals/menu-button-touch-target.spec.ts`: open the app at the `PHONE` viewport and expect the menu button's box to be at least 48px wide and 48px high. Start it with a comment saying why no scenario covers it: a touch target size is a px value, which fails test 2 of the Triage Guide's Scenario tests.
- [x] 2.2 Run it and confirm it passes. Change the menu button's `size-xxl` to `size-xl` temporarily, confirm the test fails, and restore it.
- [x] 2.3 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 3. Slice: the section links and the language selector sit where a visitor sees them

- [x] 3.1 In `tests/e2e/app/branding.spec.ts`, change "Logo sits inside the nav bar at desktop width" to match its scenario: keep the logo-inside and section-links-centred checks, and replace the mirrored-gutter check with three checks: the language selector's box lies inside the nav bar, its left edge is right of the Tournaments link's right edge, and its right gutter is no wider than the logo's left gutter plus 1px.
- [x] 3.2 Run the E2E tests of `tests/e2e/app/branding.spec.ts` and confirm they pass. Move the language selector to the start of the bar's grid temporarily (`justify-self-start` in `src/app/layout/TopNav.tsx`), confirm the test fails, and restore it.
- [x] 3.3 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 4. Wrap-up

- [x] 4.1 Run `openspec validate spec-clauses-users-perceive --type change --strict` and `npm run spec:validate`, and confirm both pass.
- [x] 4.2 Confirm no requirement or scenario in the change's deltas mentions error monitoring, a 48×48px touch target, or a layout that stays "as it is today" or "in its usual places".
- [x] 4.3 Run the branch check from `AGENTS.md`.
