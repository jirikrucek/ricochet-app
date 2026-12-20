# Observability Guide

How to verify instrumentation and set up alerts. The rules they must satisfy are in `docs/standards/observability-standard.md`.

## Verify instrumentation

Before calling instrumentation done for a change, run the app with `npm run dev` and a real DSN in `.env.local` (`VITE_SENTRY_DSN`). Make each temporary edit below, check the result, then revert it.

1. **Failed query.** Make a `queryFn` throw, for example `queryFn: () => { throw new Error('sentry test'); }` in `src/modules/players/data-access/usePlayersPage.ts`. Open the page and confirm the error lands in Sentry with `extra.queryKey` set. For a mutation, check `extra.mutationKey`.
2. **Render error.** Throw during render, for example `throw new Error('render test')` at the top of `PlayerOverview` in `src/modules/players/features/player-overview/PlayerOverview.tsx`. Confirm `AppErrorBoundary` shows the fallback screen in the selected language and the error lands in Sentry.
3. Spot-check that no secrets or tokens appear in anything you logged.

Without a DSN, local dev stays silent by design. That is expected, not a bug.

## Set up an alert

Alert rules live in Sentry, not in the repo. Satisfy the Alerting rules in `docs/standards/observability-standard.md`. Write the runbook as: what the alert means and the first thing to check.

### Web Vitals alerts

In the Production Sentry project, create one metric alert per row of the [performance targets](../standards/observability-standard.md#performance-targets) table, as the [Alerting](../standards/observability-standard.md#alerting) rules require. Link this section as the runbook of each.

**What it means**: more than 5% of Production page loads (LCP) or interactions (INP) were slower than the target over the alert's window, so the app is slow for some visitors.

**First thing to check**: open Sentry's Web Vitals view for Production, switch it to P95 and sort by the metric to find the slowest routes, then compare the alert's start with the latest deploy to see whether a change caused it.

### Chunk-load alert

In the Production Sentry project, create one metric alert on the count of events tagged `failure:chunk-load` in the `production` environment, so events that Sentry groups into different issues add up, with the threshold, window and severity below, as the [Alerting](../standards/observability-standard.md#alerting) rules require. Link this section as its runbook. Preview has no such alert.

1. **Threshold and window**: more than 20 events in 1 hour. A deploy usually produces a few from stale tabs, so a few right after one is expected and a sustained spike is not.
2. **Severity**: ticket (act this week).

**What it means**: more than 20 `failure:chunk-load` warnings arrived in 1 hour, so a deploy may have left visitors unable to load pages.

**First thing to check**: compare the alert's start with the latest deploy, then open a few of the events and see whether the failing chunk URLs belong to the old build (stale tabs, which clear on their own) or the new one (a broken deploy).
