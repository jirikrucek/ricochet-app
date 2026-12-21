# Deployment Guide

This repository is configured for Vercel deployment from the repo root.

## First-time setup in Vercel

1. Import this repository in Vercel.
2. Keep the project Root Directory as the repository root.
3. Confirm the detected settings from `vercel.json`:
   - Install Command: `npm ci` (installs strictly from `package-lock.json`)
   - Build Command: `npm run build`
   - Output Directory: `dist`

## Node version

The build needs Node 24, which `engines.node` in `package.json` names (`24.x`) and Vercel reads to pick the build's Node, over the project's own Node setting ([Vercel's docs](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)). CI and the dev container run Node 24 as well. `npm run build` runs the `cn` plugin, configured in `tools/vite/cnTables.ts`, which imports `src/ui/cnConfig.ts` with Node itself. Node imports a `.ts` file only from 22.18, where type stripping became the default, so a build on an older Node fails at deploy time. To move to a newer Node major, change `engines.node` together with the `node-version` in the CI workflows and the `node_24.x` line in `.devcontainer/Dockerfile`.

## SPA routing

Client-side routes are rewritten to `index.html` via `vercel.json`, so direct navigation to nested routes works in production.

## Content Security Policy

`vercel.json` sets a Content Security Policy whose `connect-src` allows only the app itself, Supabase and Sentry. A request to any other origin is blocked in production, so adding one means adding its origin to `connect-src`. `vite preview` serves the same headers (`tools/vite/previewHeaders.ts`), adding only a local Supabase origin to `connect-src`, so the E2E suite runs under this policy and a request to a missing origin fails a test. Sentry's origins are the exception: in E2E the Sentry DSN points at the preview server itself, so a wrong Sentry entry in `connect-src` passes every test. After changing one, check on the Preview deployment that a reported error reaches Sentry. `vite dev` doesn't serve these headers.

## Environment variables

Set these in the Vercel project settings for both Preview and Production. Preview and Production use separate Supabase projects (ADR 0013) and separate Sentry projects (ADR 0014), so each environment gets its own project's values. The build reads them, Vite inlining the `VITE_` ones into the app, so a change needs a redeploy.

| Variable | Required | Value |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | The URL of the environment's Supabase project. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | The publishable key (`sb_publishable_…`) from the Supabase dashboard, under API keys. The app fails at start-up without it. |
| `VITE_SENTRY_DSN` | Yes | The DSN of the environment's Sentry project. Without it, errors in that environment aren't reported (see `docs/standards/observability-standard.md`). |
| `SENTRY_AUTH_TOKEN` | Yes | A token of the environment's own Sentry service account (see [Sentry source map token](#sentry-source-map-token)); mark it Sensitive in Vercel. With it, the build uploads hidden source maps to the environment's Sentry project and removes them from `dist/` (`vite.config.ts`). Without it, as locally and in CI, the build emits no source maps and uploads nothing, so that environment's errors show minified stack traces. A failed upload warns in the build log and doesn't fail the deploy. |
| `SENTRY_ORG` | Yes | The slug of the Sentry organization, for the source map upload. |
| `SENTRY_PROJECT` | Yes | The slug of the environment's Sentry project, for the source map upload. |

Preview deployments show a "Preview" badge next to the logo in the top nav. The build takes it from Vercel's own `VERCEL_ENV` (see `vite.config.ts`), so there is nothing to configure. Likewise, the Sentry release of an error is the deployed commit, which the build takes from Vercel's own `VERCEL_GIT_COMMIT_SHA`.

### Sentry source map token

Each environment's `SENTRY_AUTH_TOKEN` comes from a Sentry service account of its own, which reaches only that environment's Sentry project. Vercel builds every branch as a Preview, including Dependabot's, so the Preview token runs with code no one has reviewed yet. An organization auth token would reach the Production project too, since it covers every project in the organization.

1. In Sentry, under Settings, Service Accounts, create one account per environment (a Manager or Owner can). Set its Project Access to Specific projects, with only the environment's project; its Release permission to Admin; its Project permission to Read & Write; and every other permission to No Access.
2. Under the account's Access Tokens, create a token with all available scopes and an expiry of one year, so a leaked token stops working within a year.
3. Set it as `SENTRY_AUTH_TOKEN` for that environment in Vercel, and redeploy. A wrong token, permission or slug shows as a `sentry-vite-plugin` warning in the build log.
4. Before the token expires, create a new one, replace it in Vercel and delete the old one.

## Releasing a database change

A migration, and the data the app needs in it, are not part of the Vercel deploy. They reach the Preview and Production Supabase projects by hand, so run them in this order. A frontend that is deployed first shows its error state until the table exists and holds rows.

Once per machine, authenticate: `npx supabase login`. The CLI acts on one linked project at a time: `npx supabase link --project-ref <ref>` (the ref is in the Supabase dashboard URL) switches it. The link lives in the gitignored `supabase/.temp/`, and the `--remote` flag on `db push` and `db query` below makes them act on it. Without `--remote` they act on the local database. Both ask before changing the linked project, and pressing Enter declines.

To apply a database change to a project:

- Apply the migrations: `npx supabase db push --remote`.
- Load the production data. The scripts live in the gitignored `supabase/data/` and are idempotent (`insert … on conflict`, relying on the table's natural key), so running one again is safe. Run each script against the linked project: `npx supabase db query -f ./supabase/data/<script>.sql --remote`. Never run one against a local or CI database, which is what the command does if `--remote` is left out (see `docs/standards/testing-standard.md`). In the dev container, `supabase/data/` is the host folder that the `RICOCHET_APP_SUPABASE_DATA` environment variable names on the host (see `.devcontainer/devcontainer.json`); without it, the folder is empty.

Release in this order:

1. While the pull request is open, link the Preview project and apply the change to it. Check the pull request's Preview deployment.
2. Right before merging, link the Production project and apply the change to it.
3. Merge, so Vercel deploys the frontend.
4. Smoke-check the deployed app: the page lists rows, and `VITE_SENTRY_DSN` is set so a failure would be reported.

Adding a value the database restricts needs more than a migration. A new nationality needs a migration that widens the `players_nationality_known` check, a flag in `src/shared/ui/flags.ts`, and a name in each locale file.

### Rolling back

Revert the Vercel deploy first. A migration that only adds a table is safe to leave in place, so the previous frontend keeps working. If it must go, drop what it added, for example `drop table public.players; drop type public.player_sex;`.
