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

### Create an alert with the Sentry API

An agent creates an alert with the Sentry API, on the regional host `de.sentry.io`, so every call goes to `https://de.sentry.io/api/0/`.

1. **Get access.** The human creates a personal token in Sentry with the scopes `org:read`, `project:read`, `alerts:read` and `alerts:write`. A GitHub environment secret such as `SENTRY_PERSONAL_TOKEN` can't be read from a local session, so the human hands the token over as a file outside the repo, and the agent reads it from there. Revoke the token and delete the file afterwards.
2. **Use detectors and workflows.** The legacy `alert-rules` endpoint returns 404. An alert is a detector, created with `POST /organizations/<organization>/projects/<project>/detectors/`, plus a workflow that notifies, created with `POST /organizations/<organization>/workflows/`.
3. **Set the environment.** A detector's data source needs an environment. It is `production` in both Sentry projects: the app's environment is the Vite `MODE` (`src/lib/sentry.ts`), so the project, `ricochet-app` or `ricochet-app-preview`, is what separates Preview from Production.
4. **Query the right spans.** LCP is on `ui.webvital.lcp` spans and INP on `ui.interaction.click` spans, so the alert queries are `has:measurements.lcp` and `has:measurements.inp`.
5. **Keep the window within 24 hours.** A metric alert's window is at most 24 hours.
6. **Pick the priority and its email.** Sentry has only low and high priority: map a ticket alert to low and a page alert to high. Sentry's default alert emails only on high priority, so a low-priority alert needs its own email workflow.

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
