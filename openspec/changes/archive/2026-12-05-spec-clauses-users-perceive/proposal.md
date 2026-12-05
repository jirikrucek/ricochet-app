## Why

[#309](https://github.com/jirikrucek/ricochet-app/issues/309) kept 42 requirements in `openspec/specs/` that pass the three tests of the [Triage Guide's Scenario tests](../../../../docs/guides/triage-guide.md#scenario-tests). Three of them still contain a clause that fails test 2 (a user perceives it) or that no reader can check: a monitoring event, a px value, and a layout that stays "as it is today". The specs should state only what a **visitor** meets and sees, so that the behavior they protect is the behavior the **visitor** gets.

## What Changes

- **Player overview shows loading, error, and empty states**: the requirement no longer says the failure is reported per the observability standard, and the scenario "Fetching fails" loses its step "the failure is reported to error monitoring". The E2E test of "Fetching fails" stops reading Sentry envelopes. A unit test of `src/lib/queryClient.ts` proves the reporting instead.
- **Menu button is accessible and localized**: the sentence "The menu button SHALL have a touch target of at least 48×48px" is removed. An internals test proves the size instead.
- **Logo fits within the top nav bar at every viewport width**: "the nav bar's height and the position of its other items (section links and language selector) SHALL stay as they are today" becomes what a **visitor** sees at widths of 744px and above: the section links sit centred in the top nav bar and the language selector sits at its right end. The scenario "Logo sits inside the nav bar at desktop width" says the same in place of "stay in their usual places", and its E2E test checks that, not mirrored gutters.

No app behavior changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `players/player-overview`: the requirement "Player overview shows loading, error, and empty states" and its scenario "Fetching fails" no longer state that a failure is reported to error monitoring.
- `app/navigation`: the requirement "Menu button is accessible and localized" no longer states a touch target size.
- `app/branding`: the requirement "Logo fits within the top nav bar at every viewport width" and its scenario "Logo sits inside the nav bar at desktop width" state where the section links and the language selector sit, not that they stay as they are today.

## Below the Spec

- **A failed query is reported to Sentry** (fails test 2: a monitoring event): proven by a unit test of `src/lib/queryClient.ts`, `src/lib/queryClient.unit.test.ts`, which fails when the query cache's error handler no longer calls `Sentry.captureException`.
- **The menu button's touch target is at least 48×48px** (fails test 2: a px value): proven by an internals test in `tests/e2e/internals/`, which measures the menu button at a 375px-wide viewport. Nothing below a browser measures layout.

## Impact

- **Specs:** `openspec/specs/players/player-overview/spec.md`, `openspec/specs/app/navigation/spec.md` and `openspec/specs/app/branding/spec.md`, through the deltas in this change.
- **Tests:** `tests/e2e/players/states.spec.ts` (the "Fetching fails" test), `tests/e2e/app/branding.spec.ts` (the "Logo sits inside the nav bar at desktop width" test), a new `src/lib/queryClient.unit.test.ts`, and a new internals test in `tests/e2e/internals/`.
- **App code:** none.
- **Dependencies:** none.

## Out of Scope

- Removing whole requirements that fail the three tests: that is [#309](https://github.com/jirikrucek/ricochet-app/issues/309).
- The mutation cache's error handler in `src/lib/queryClient.ts`: no scenario states it, and the issue asks only for a failed query.
- The nav bar's height: no test checks it today, and this change adds none.
- Changing the menu button's size or the nav bar's layout.

## Traceability

- Issue: [#310, Remove the clauses that fail the three bug tests from kept spec requirements](https://github.com/jirikrucek/ricochet-app/issues/310)
- Related: [#309](https://github.com/jirikrucek/ricochet-app/issues/309), which checked every requirement against the three tests.
