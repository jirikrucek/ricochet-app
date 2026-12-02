## Context

`AppErrorBoundary` (a `Sentry.ErrorBoundary`) wraps `<RouterProvider>` from outside (`src/app/AppProviders.tsx`). The router (`src/router.tsx`) is created with only its route tree. In `@tanstack/react-router`, `MatchesInner` wraps the matched route in its own `CatchBoundary` unless `disableGlobalCatchBoundary` is set, and that boundary renders the library's English `ErrorComponent` and calls `onCatch` only outside production, where it is `undefined`. So a render error never leaves the router: no fallback in the UI language, no Sentry event.

Facts found while planning:

- `Match` adds a per-route `CatchBoundary` only when the route or the router sets `errorComponent` / `defaultErrorComponent`. The app sets neither, so with the global boundary off nothing between the route and `AppErrorBoundary` catches a render error.
- `Sentry.ErrorBoundary` reports the error itself, once, in `componentDidCatch`.
- `AppProviders` imports the router singleton, so a test can't mount the provider wiring with a route that throws.

ADRs in force that touch this change:

- **ADR 0014:** render errors reach Sentry through `AppErrorBoundary`. This change makes that true for route errors; it decides nothing new.
- **ADR 0005:** the fallback text stays in the `errors` translations.
- **ADR 0009:** the E2E test asserts roles and text, never pixels.

No ADR in force needs revisiting.

## Goals / Non-Goals

**Goals:**

- A route's render error shows the `AppErrorBoundary` fallback in the UI language and is reported once.
- A test mounts the real provider and router wiring with a route that throws, and fails on today's code.

**Non-Goals:**

- A translated not-found page, the fallback's design, errors thrown while a route loads.

## Decisions

### 1. Turn the router's global catch boundary off

```mermaid
flowchart LR
  route["Route component<br/>throws while rendering"]
  boundary["AppErrorBoundary<br/>(Sentry.ErrorBoundary)"]
  fallback["Translated fallback<br/>+ Reload page"]
  sentry[["Sentry<br/>one captureException"]]
  route --> boundary
  boundary --> fallback
  boundary --> sentry
```

`createRouter` gets `disableGlobalCatchBoundary: true`. The error then propagates to the boundary the app already has, which already renders the fallback and reports.

- **Why not `defaultErrorComponent` + `defaultOnCatch`:** it would duplicate the fallback and the reporting inside the router, two places that must stay in step. `AppErrorBoundary` stays the one owner of both.
- **Why not `onCaughtError: Sentry.reactErrorHandler()` in `createRoot`, which the issue proposes alongside:** `Sentry.ErrorBoundary` already reports the error it catches, so the handler would report the same error a second time. Sentry documents `reactErrorHandler` for boundaries that are not Sentry's. The exactly-one-report scenario is the guard.
- **Trade-off:** the fallback replaces the whole page, navigation included, instead of one route's area. That is what `AppErrorBoundary` does for every other render error, and **Reload page** is the way out.

### 2. Build the router with a function, and pass it to `AppProviders`

`src/lib/createAppRouter.ts` exports `createAppRouter(options)`, which holds the router's configuration, and `src/router.tsx` makes the `router` singleton with it. The factory sits outside `src/router.tsx` because that file imports the generated route tree, which pulls in every route and the Supabase client. `AppProviders` takes the router as a prop, and `main.tsx` passes the singleton. A test calls `createAppRouter` with a route tree whose route throws and a memory history, and renders the real `AppProviders`.

- **Why not `vi.mock('@/router')`:** it replaces the configuration under test, so the test would pass without `disableGlobalCatchBoundary`.

## Risks / Trade-offs

- [A future route sets `errorComponent` and hides its errors from Sentry] -> the observability standard already says not to swallow errors; a route-level fallback would have to report too.
- [`disableGlobalCatchBoundary` also stops the router's dev-only warning about uncaught route errors] -> the warning only repeats what the thrown error already shows in development.

## Migration Plan

None: no data or configuration. Rolling back is reverting the option.

## Open Questions

None.
