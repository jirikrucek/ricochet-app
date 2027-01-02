# Observability Standard

This is a client-only SPA ([ADR 0001](../adr/ADR0001-adopt-spa-platform-and-core-stack.md)) — there is no application server to instrument. Observability here means: client errors reach Sentry, logs are structured and queryable, and what gets alerted on are user-facing symptoms, not backend causes.

## Error reporting

Error reporting is wired once, in `src/lib/sentry.ts`, `src/lib/queryClient.ts` and `src/app/AppErrorBoundary.tsx`:

- `initSentry(router)` (from `src/lib/sentry.ts`) runs once in `main.tsx` before render. It does nothing when `VITE_SENTRY_DSN` is unset, so local dev needs no special-casing. The DSN stays blank in `.env.example` and is set per environment (see [deployment guide](../guides/deployment-guide.md)).
- `AppErrorBoundary` wraps the app, reports render errors, and shows a translated fallback screen.
- The shared `QueryClient` reports every failed query and mutation through its `QueryCache`/`MutationCache` `onError`, with the query or mutation key attached. A failed query also carries two tags to filter by: `query_source`, the table or RPC name, and `http_status`, the response's HTTP status, 0 when the request got no answer and absent when the error has none, such as a row that fails validation. Sentry groups the failures of each `query_source` apart.

Rules:

- **Don't add error reporting to a component just so a failure is seen.** A query or mutation failure is already reported; component-level error UI is only for user-facing messaging.
- **Report unrecovered failures.** Rethrow an unrecovered error so the shared handler can report it, or call `Sentry.captureException` when no shared handler sees the error. A successful recovery, such as serving page 1 for an out-of-range list request, does not report a query failure.
- **Every `data-access/api/` function throws its Supabase error through `withStatus`** (`src/shared/data-access/api/withStatus.ts`), directly or through `fetchListPage`. The query client retries a failed query only when its error carries a transient HTTP status, so a Supabase error thrown as it is gets no retry, not even on a network drop, and reaches Sentry without a message or the query's stack.
- **The first element of every query key is the table or RPC name it reads, followed by any ids or filters** (`['players']`, `['players', id]`). The shared `onError` attaches the key to the Sentry event and takes `query_source` from it, so the key is what tells you which Supabase table a failure came from and lets you find the request in Supabase's own logs; there is no custom request-id header.
- **A route chunk or a language file that fails to load is reported as a warning.** `initSentry` listens for Vite's `vite:preloadError` event and reports its error with the tag `failure: chunk-load`. The listener never calls `preventDefault()`, because TanStack Router's one-time reload of a stale page depends on Vite rethrowing the error. The event also fires for a failed hover preload, a failed CSS preload and a failed language file (`src/lib/i18n.ts`), so a warning doesn't always mean a visitor was reloaded.
- **Session Replay is not enabled.** If it is added, keep the SDK's default text and input masking on.

## Structured logging

Use `Sentry.logger.*` (exported by `src/lib/sentry.ts`) instead of `console.*`. `console.*` is not structured and isn't captured anywhere; ESLint rejects it in `src/`.

- Pick the level deliberately: `trace`, `debug`, `info`, `warn`, `error` or `fatal`.
- Pass structured `attributes`, not an interpolated string:
  ```ts
  // BAD
  Sentry.logger.error(`Failed to load tournament ${id}: ${err.message}`);

  // GOOD
  Sentry.logger.error('tournament_load_failed', { tournamentId: id, error: err.message });
  ```
- Never log Supabase access or refresh tokens, the publishable key, or full user records. Log an allowlist of fields.
- `Sentry.logger.*` is for diagnostic detail. Actual failures go to `Sentry.captureException`; don't replace it with `logger.error`.

## Performance

Route-change and page-load performance comes from `tanstackRouterBrowserTracingIntegration(router)`, with transactions named by route pattern (`/tournaments/$tournamentId`), not raw URL. A new route needs no extra wiring. No separate RUM vendor is used.

A custom metric or span attribute must use a bounded label set (route template, status class) — never a user id, raw URL, or error message text.

### Performance targets

In Production, as Sentry measures them from real visits, the 95th percentile (P95) must stay within Google's "good" thresholds. Google defines those at P75; a P95 target also covers the slowest visits, typically on low-end phones and slow networks.

| Metric | P95 target |
| --- | --- |
| Largest Contentful Paint (LCP) | at most 2.5 s |
| Interaction to Next Paint (INP) | at most 200 ms |

Preview has no targets.

## Alerting

Alert on symptoms, not causes (an app-wide error-rate spike, a new unseen error type), never on a single low-severity `Sentry.logger.warn`. Every alert uses one of two severities, page (act now) or ticket (act this week), and links to a short runbook. Setting them up is described in the [observability guide](../guides/observability-guide.md).

A missed [performance target](#performance-targets) is a symptom too: Production has one ticket alert per target, each on its P95 over 24 hours, the longest window a Sentry metric alert accepts.

A deploy that keeps browsers from loading a route's code or a language's texts is a symptom too: Production has one ticket alert on `failure:chunk-load` warnings, with its threshold and window and the runbook in the [observability guide](../guides/observability-guide.md#chunk-load-alert).

An outage of the main page is a symptom too: Production has one page alert on the downtime issue of its uptime monitor, with the monitor's settings and the runbook in the [observability guide](../guides/observability-guide.md#uptime-monitor).
