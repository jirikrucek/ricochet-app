## Why

A render error inside a route never reaches `AppErrorBoundary`: TanStack Router wraps every route match in its own global `CatchBoundary`, which shows the library's unstyled, English-only "Something went wrong!" screen and reports nothing. A **visitor** in any other language sees English text with no **Reload page** button, and the crash is invisible in Sentry. This contradicts ADR 0014 and the observability standard, which send render errors through `AppErrorBoundary`.

## What Changes

- A render error in any route shows the `AppErrorBoundary` fallback in the UI language (`errors.unexpectedTitle`, `errors.unexpectedDescription`, **Reload page**) and is reported to Sentry once.
- The router no longer installs its own global catch boundary (`disableGlobalCatchBoundary: true`), so the error reaches `AppErrorBoundary`.
- The router is built by a function, and `AppProviders` takes the router it renders, so a test can mount the real provider wiring with a route that throws.
- No change to the fallback's design or text.

## Capabilities

### New Capabilities

- `app/unexpected-errors`: what a **visitor** sees, and what error monitoring receives, when a page fails to render.

### Modified Capabilities

None.

## Impact

- **App code:** `src/lib/createAppRouter.ts` (new), `src/router.tsx`, `src/app/AppProviders.tsx`, `src/main.tsx`.
- **Tests:** a unit test of the provider and router wiring (`src/app/AppProviders.unit.test.tsx`) and an E2E test in `tests/e2e/app/unexpected-errors.spec.ts`.
- **Specs:** `openspec/specs/app/unexpected-errors/spec.md`, through the delta in this change.
- **Dependencies:** none.

## Out of Scope

- A translated not-found page for unknown URLs (the router's default "Not Found" is also untranslated).
- Changing the fallback's design.
- Errors thrown while a route loads (`beforeLoad`, loaders, search validation), which the router shows through its own error component; the app has none that can fail today.

## Traceability

- Issue: [#210, Send route render errors to AppErrorBoundary and Sentry](https://github.com/jirikrucek/ricochet-app/issues/210)
- Related: [ADR 0014](../../../docs/adr/ADR0014-report-client-errors-and-logs-to-sentry.md), which sends render errors through `AppErrorBoundary`, and the [observability standard](../../../docs/standards/observability-standard.md).
