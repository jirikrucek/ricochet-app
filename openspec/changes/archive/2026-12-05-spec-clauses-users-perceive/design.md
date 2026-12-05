## Context

The proposal takes three clauses out of the specs, and each one needs its proof moved or rewritten. No app code changes. Here is what the clauses look like today:

- **Reporting a failed query**: `src/lib/queryClient.ts` creates the shared `QueryClient`, and its `QueryCache` `onError` calls `Sentry.captureException(error, { extra: { queryKey } })`. Its only proof is the E2E test "Fetching fails" in `tests/e2e/players/states.spec.ts`. That test routes `**/api/1/envelope/**` itself, through a local `sentryEnvelopes` helper, and polls for an event that names `players_sorted`. No unit test covers `src/lib/queryClient.ts`.
- **Touch target**: the menu button in `src/app/layout/TopNav.tsx` is `size-xxl`, and `--spacing-xxl` is 48px, so the button is 48×48 today. No test checks its size.
- **Nav bar layout at desktop width**: from the `tablet` breakpoint (744px) the nav bar's row is a three-column grid: the logo at the start, the section links centred, the language selector at the end. The bar's row has the same horizontal padding on both sides. The E2E test "Logo sits inside the nav bar at desktop width" checks that the section links are centred (±2px) and that the selector's right gutter equals the logo's left gutter (±1px).

The in-force ADRs that touch this change:

- **ADR 0009**: E2E tests assert structure, such as element sizes and positions, and never pixel snapshots. The branding test and the new internals test measure boxes, which the ADR allows.
- **ADR 0014**: failed queries reach Sentry through the shared TanStack Query cache handlers. The change keeps the handler and moves its proof from an E2E test to a unit test.

No ADR in force needs revisiting.

## Goals / Non-Goals

**Goals:**

- Each clause the proposal removes stays proven, at the level the [Testing Standard's Spec scenarios](../../../../docs/standards/testing-standard.md#spec-scenarios) allows for behavior that fails the three tests.
- Each changed scenario's E2E test checks what the scenario now states, and nothing the specs no longer state.

**Non-Goals:**

- Changing app code, the nav bar's layout or the menu button's size.
- Testing the mutation cache's error handler.

## Decisions

```mermaid
flowchart LR
  subgraph spec["Spec scenarios (E2E)"]
    fetching["Fetching fails<br/>tests/e2e/players/states.spec.ts"]
    desktop["Logo sits inside the nav bar at desktop width<br/>tests/e2e/app/branding.spec.ts"]
  end
  subgraph below["Below the Spec"]
    unit["queryClient reports a failed query<br/>src/lib/queryClient.unit.test.ts"]
    internals["Menu button touch target<br/>tests/e2e/internals/"]
  end
  fetching -. "Sentry check moves to" .-> unit
  nav["Menu button is accessible and localized<br/>(48×48px sentence removed)"] -. "size check added in" .-> internals
```

### 1. A unit test of `src/lib/queryClient.ts` proves a failed query is reported

`src/lib/queryClient.unit.test.ts` runs in the `unit` project (Node, no DOM). It mocks `./sentry` with a `captureException` spy, then fetches a query that rejects through the exported `queryClient` with `retry: false`. It expects `captureException` to have been called with the query's error and `{ extra: { queryKey } }`.

- **Why a unit test:** the reporting is a call from the cache handler to Sentry, and nothing in it needs a browser. Remove the `onError` handler and the test fails, which is what the issue's acceptance criterion asks for.
- **Why mock `./sentry`:** with no `VITE_SENTRY_DSN` in unit tests, `Sentry.captureException` is a no-op, so the test can only see the call through a spy. Mocking the module the code imports keeps the test at the seam `src/lib/queryClient.ts` already has.
- **Alternative: keep the envelope check in the E2E test as well.** Rejected: the E2E test would still prove a clause no scenario states, which the Testing Standard forbids.

### 2. "Fetching fails" stops reading Sentry envelopes, and still allows the report

The test drops the `sentryEnvelopes` helper, which nothing else uses, and its poll. It keeps `allowSentryReports(FAILED_PLAYERS_QUERY)`. The app still reports the failure, and `failOnPageErrors` fails a test on any report it doesn't allow, as "Retry after a failure" already relies on. `acceptSentryEnvelopes` answers the report, so the browser logs no 404.

### 3. The desktop branding test checks where the section links and the language selector sit

The test keeps its first two checks: the logo is inside the bar, and the section links are centred in the bar (±2px). For "the language selector sits at the right end of the nav bar" it checks three things:

- **Order:** the selector's left edge is right of the Tournaments link's right edge.
- **Inside the bar:** the selector's box lies inside the nav bar's box.
- **Right alignment:** the selector's right gutter, the distance from its right edge to the bar's right edge, is no wider than the logo's left gutter plus 1px. The logo is the bar's first item, so its left gutter is the space before the bar's content: its padding, plus the centring margin when the bar is wider than the app shell. A selector at the right end has no more than that space to its right.

- **Why not mirrored gutters:** "equal to the logo's gutter" checks the symmetry of a past layout. "No wider than" checks that the selector is at the end of the bar, which is what the scenario now states.
- **Why not the bar's height:** no test checked it before, and the requirement no longer mentions it.

### 4. An internals test proves the menu button's touch target

A new `tests/e2e/internals/menu-button-touch-target.spec.ts` opens the app at the `PHONE` viewport (375px wide), where the menu button shows. It expects the button's box to be at least 48px wide and 48px high. Its header comment says why no scenario covers it: a touch target size is a px value, which fails test 2 of the [Triage Guide's Scenario tests](../../../../docs/guides/triage-guide.md#scenario-tests).

- **Why an internals test:** jsdom computes no layout, so a unit test could only check the `size-xxl` class name, which says nothing about the rendered size.

## Risks / Trade-offs

- [No test now sees a failed query's report leave the browser] -> the unit test proves the cache handler calls `Sentry.captureException`, and the shared E2E fixture (`tests/e2e/fixtures.ts`) flushes the app's Sentry client after every test, failing when the app didn't start Sentry or the client couldn't send its reports. What stays unproven is that the SDK turns this one error into an event, which is Sentry's own behavior.
- [The unit test imports `queryClient` at module load, so the mock must be in place first] -> `vi.mock('./sentry', ...)` is hoisted above the import.
- [The right-alignment check is looser than the mirrored-gutter check it replaces] -> a selector that drifts left by more than 1px still fails, and the inside-the-bar check fails one that spills past the bar's right edge. A selector that drifts right within the bar would only make the bar's padding uneven, which the specs don't state.

## Migration Plan

None: tests and specs only. Rolling back is reverting the commits.

## Open Questions

None.
