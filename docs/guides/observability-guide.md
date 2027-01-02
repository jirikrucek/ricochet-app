# Observability Guide

How to verify instrumentation and set up alerts. The rules they must satisfy are in `docs/standards/observability-standard.md`.

## Verify instrumentation

Before calling instrumentation done for a change, run the app with `npm run dev` and a real DSN in `.env.local` (`VITE_SENTRY_DSN`). Make each temporary edit below, check the result, then revert it.

1. **Failed query.** Make a `queryFn` throw, for example `queryFn: () => { throw new Error('sentry test'); }` in `src/modules/players/data-access/usePlayersPage.ts`. Open the page and confirm the error lands in Sentry with `extra.queryKey` and the tag `query_source` set. For a mutation, check `extra.mutationKey`.
2. **Render error.** Throw during render, for example `throw new Error('render test')` at the top of `PlayerOverview` in `src/modules/players/features/player-overview/PlayerOverview.tsx`. Confirm `AppErrorBoundary` shows the fallback screen in the selected language and the error lands in Sentry.
3. Spot-check that no secrets or tokens appear in anything you logged.

Without a DSN, local dev stays silent by design. That is expected, not a bug.

## Set up an alert

Alert rules live in Sentry, not in the repo. Satisfy the Alerting rules in `docs/standards/observability-standard.md`. Write the runbook as: what the alert means and the first thing to check.

### Create an alert with the Sentry API

An agent creates an alert with the Sentry API, on the regional host `de.sentry.io`, so every call goes to `https://de.sentry.io/api/0/`.

1. **Get access.** The human creates a personal token in Sentry with the scopes `org:read`, `project:read`, `alerts:read` and `alerts:write`. A GitHub environment secret such as `SENTRY_PERSONAL_TOKEN` can't be read from a local session, so the human hands the token over as a file outside the repo, and the agent reads it from there. Revoke the token and delete the file afterwards.
2. **Use detectors and workflows.** The legacy `alert-rules` endpoint returns 404. An alert is a detector, created with `POST /organizations/<organization>/projects/<project>/detectors/`, plus a workflow that notifies, created with `POST /organizations/<organization>/workflows/`.
3. **Set the environment.** A detector's data source needs an environment. The app's environment is Vercel's `VERCEL_ENV` (`src/lib/sentry.ts`), so it is `production` in the `ricochet-app` project and `preview` in the `ricochet-app-preview` project.
4. **Query the right spans.** LCP is on `ui.webvital.lcp` spans and INP on `ui.interaction.click` spans, so the alert queries are `has:measurements.lcp` and `has:measurements.inp`.
5. **Keep the window within 24 hours.** A metric alert's window is at most 24 hours.
6. **Pick the priority and its email.** Sentry has only low and high priority: map a ticket alert to low and a page alert to high. Sentry's default alert emails only on high priority, so a low-priority alert needs its own email workflow, as does the [uptime monitor](#uptime-monitor).

### Web Vitals alerts

In the Production Sentry project, create one metric alert per row of the [performance targets](../standards/observability-standard.md#performance-targets) table, as the [Alerting](../standards/observability-standard.md#alerting) rules require. Link this section as the runbook of each.

**What it means**: more than 5% of Production page loads (LCP) or interactions (INP) were slower than the target over the alert's window, so the app is slow for some visitors.

**First thing to check**: open Sentry's Web Vitals view for Production, switch it to P95 and sort by the metric to find the slowest routes, then compare the alert's start with the latest deploy to see whether a change caused it.

### Chunk-load alert

In the Production Sentry project, create one metric alert on the count of events tagged `failure:chunk-load` in the `production` environment, so events that Sentry groups into different issues add up, with the threshold, window and severity below, as the [Alerting](../standards/observability-standard.md#alerting) rules require. Link this section as its runbook. Preview has no such alert.

1. **Threshold and window**: more than 2 events in 24 hours, low enough for Production's few visits to reach. Stale tabs can produce a few after a deploy. Raise the threshold when they alone trip the alert.
2. **Severity**: ticket (act this week).

**What it means**: more than 2 `failure:chunk-load` warnings arrived in 24 hours, so a deploy may have left visitors unable to load pages, or the texts of their language.

**First thing to check**: compare the alert's start with the latest deploy, then open a few of the events and see whether the failing chunk URLs belong to the old build (stale tabs: a failed navigation reloads the tab once, and a language file, such as `cs-<hash>.js`, keeps failing until the visitor reloads) or the new one (a broken deploy).

### Uptime monitor

In the Production Sentry project, keep one uptime monitor on the app's main page, which measures the [availability target](../standards/nfr-standard.md#availability-target), with one alert on its downtime issue, as the [Alerting](../standards/observability-standard.md#alerting) rules require. Link this section as the runbook. Preview has no monitor.

The main page is static, so the check fails when Vercel doesn't serve it and passes when Supabase is down.

1. **Request**: `GET https://ricochet-app-psi.vercel.app/`, Production's address, in the `production` environment, without headers. When Production gets a custom domain, change the address here and in the monitor: a check of the old address passes while the domain's DNS or certificate fails.
2. **Interval and timeout**: every 5 minutes, 5 seconds.
3. **Thresholds**: a downtime issue after 3 failures in a row, resolved after 1 success.
4. **Alert**: an email to the maintainer when an issue is created and when a resolved issue regresses. Sentry keeps one issue per uptime monitor, so every outage after the first is a regression, which its default high-priority alert has no trigger for.
5. **Severity**: page (act now).

**What it means**: three checks in a row failed, so visitors have been unable to open the app for about 15 minutes.

**First thing to check**: open the main page in a private window. When it opens, read the failed check's status code and error in the downtime issue: a timeout means that the page is slow, and a changed address or a login page in front of it fails only the check. When it doesn't open, compare the start of the outage with the latest Production deploy in Vercel and roll that deploy back if it is the cause, then check [Vercel's status page](https://www.vercel-status.com/).

#### Read 30-day availability

Compare the result with the [availability target](../standards/nfr-standard.md#availability-target). It needs a Sentry token with `org:read`, handed over as [Create an alert with the Sentry API](#create-an-alert-with-the-sentry-api) says, here in `~/sentry-token`.

1. Take the monitor's ID from the end of its address in Sentry, under **Monitors**.
2. Read the count of checks by outcome over the last 30 days:

   ```sh
   curl -sS -G "https://de.sentry.io/api/0/organizations/<organization>/uptime-stats/" \
     -H "Authorization: Bearer $(cat ~/sentry-token)" \
     -d uptimeDetectorId=<monitor ID> -d since=$(($(date +%s) - 30 * 86400)) -d resolution=24h |
     jq '[.[][][1]] | {success: (map(.success) | add), failed: (map(.failure + .failure_incident) | add), missed: (map(.missed_window) | add)} | . + {availability: (100 * .success / (.success + .failed))}'
   ```

3. `availability` is the percentage of checks that passed. `failed` counts the failures before and during a downtime issue. `missed` counts the checks Sentry didn't make, which say nothing about the app, so they are left out. A full 30 days has 8,640 checks, of which the target allows 86 to fail. The monitor has run since 2026-12-24, so a result before 2027-01-23 covers fewer days.
