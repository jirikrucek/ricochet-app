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

Set these in the Vercel project settings for both Preview and Production. Preview and Production use separate Supabase projects (ADR 0040) and separate Sentry projects (ADR 0014), so each environment gets its own project's values. The build reads them, Vite inlining the `VITE_` ones into the app, so a change needs a redeploy.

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

1. In Sentry, under Settings, Service Accounts, create one account per environment (a Manager or Owner can). Set its Project Access to Specific projects, with only the environment's project; its Project permission to Read & Write; and every other permission, Release included, to No Access.
2. Under the account's Access Tokens, create a token with all available scopes and an expiry of one year, so a leaked token stops working within a year.
3. Set it as `SENTRY_AUTH_TOKEN` for that environment in Vercel, and redeploy. A wrong token, permission or slug shows as a `sentry-vite-plugin` warning in the build log.
4. Before the token expires, create a new one, replace it in Vercel and delete the old one.

## Releasing a database change

GitHub workflows apply the migrations, and a person loads the data by hand ([ADR 0040](../adr/ADR0040-migrations-reach-separate-supabase-projects-and-private-data-stays-in-production.md)). What a migration must respect is in the [Security Standard](../standards/security-standard.md#releasing-a-migration).

1. **Pull request**: once the verification checks pass on a pull request that changes `supabase/migrations/`, `preview-migrations.yml` applies its new migrations to Preview and reports the commit status `Preview migration`. It runs again after each push. When it fails, open its run: the error says what to do, or names the section of this guide that does.
2. **Review**: load the data the change brings [into Preview](#loading-production-data), where a table with private production data gets made-up rows, then check the pull request's Preview deployment.
3. **Before merging**: when a migration deletes data, take a [backup](#backing-up-production) of Production.
4. **Merge**: `production-migrations.yml` applies the new migrations to Production, in the job `Production migration`. Vercel releases the new frontend to the production domain only after that job passes.
5. **After merging**: wait until `Production migration` passes, and open its run: a warning there means [an edited migration](#an-edited-migration-in-production). Then load the production data [into Production](#loading-production-data) when the change brings any, and smoke-check the app: the page lists rows, and `VITE_SENTRY_DSN` is set so a failure would be reported.

When `Production migration` fails, the old frontend stays live. The run names the migration and the Postgres error code, and a failed migration is rolled back whole. When the cause is outside the code, such as a paused project or a row that breaks a new constraint, correct it and re-run the job. Otherwise edit the migration in a new pull request, since Production never applied it and would stop at it again before any newer one. Preview has its old version, so [take that back](#repairing-preview) first. While the job can't pass, **Force Promote** on the deployment in Vercel releases a frontend that doesn't need the migration.

Adding a value the database restricts needs more than a migration. A new country, for nationalities and host countries alike, needs a migration that only adds its code to the `country_code` enum (`alter type public.country_code add value '<code>'`), because a new value can't be used in the transaction that adds it. It also needs the database types regenerated (`npm run supabase:types`), an entry in the `countryCodes` list in `src/shared/domain/types/countryCode.ts`, a flag in `src/shared/ui/flags.ts`, and a name in each locale file.

### Loading production data

Which data goes into which project:

- **Public production data**, the rows the app shows to every visitor, goes into both projects.
- **Private production data**, such as emails, phone numbers or user accounts, goes only into Production. Never load or copy it into Preview, where a pull request's SQL runs before anyone has reviewed it. The scripts below don't cover it: the change that adds the first table with such data says how its real rows get into Production.
- **A table that holds private production data** gets made-up rows in Preview. The change that adds the table brings them in a script for `supabase/data/preview/scripts/`, never in a migration, which would add them to Production too.

The scripts and the backups live in one folder per project, all gitignored because no production data, public included, is stored on GitHub:

| Folder | Holds | Agents |
| --- | --- | --- |
| `supabase/data/preview/scripts/` | Data for Preview only: mostly made-up rows, and public production data | Read and write |
| `supabase/data/preview/backups/` | Backups of Preview | Read only |
| `supabase/data/production/scripts/` | Data for Production only: public production data | No access |
| `supabase/data/production/backups/` | [Backups of Production](#backing-up-production) | No access |

What enforces the **Agents** column, and what gets past it, is in the [Hooks Guide](hooks-guide.md#keep-to-the-supabase-data-folders-agents-may-use).

- **Never put private data in `supabase/data/`**, except in a backup of Production, nor a source file with columns the app doesn't show: what an agent reads goes to its model provider. Put no file outside the four folders; only a test of the [backup and restore scripts](backup-guide.md) adds one, `supabase/data/local/backups/`, with seed data.
- **A script for both projects has a copy in each project's `scripts/`.** An agent writes the one for Preview, and a person reads it and copies it to `supabase/data/production/scripts/`.
- **Use the main checkout's folders.** The pull request doesn't carry a script, and a copy in a worktree is deleted with the worktree.

Once per machine, authenticate: `npx supabase login`. The CLI acts on one linked project at a time: `npx supabase link --project-ref <ref>` (the ref is in the Supabase dashboard URL) switches it. The link lives in the gitignored `supabase/.temp/`, and the `--remote` flag makes a command act on it, after asking; pressing Enter declines. Without `--remote` a command acts on the local database.

The scripts are idempotent (`insert … on conflict`, relying on the table's natural key), so running one again is safe. Agents can change the scripts for Preview, and no pull request shows it, so read the whole script before each run against a hosted project. Run each script against the linked project, which must be the one its path names: `npx supabase db query -f ./supabase/data/<preview|production>/scripts/<script>.sql --remote`. Never run one against a local or CI database, which is what the command does if `--remote` is left out (see `docs/standards/testing-standard.md`). In the dev container, `supabase/data/` is the host folder that the `RICOCHET_APP_SUPABASE_DATA` environment variable names on the host (see `.devcontainer/devcontainer.json`); without it, the folder is empty. `supabase/data/production/` is always empty and read-only there, so run the Production scripts from the checkout on the host that has the folder.

### Backing up Production

A person takes a backup as the [Backup Guide](backup-guide.md) says.

### Repairing Preview

All open pull requests share the one Preview database, so `preview-migrations.yml` stops before it changes anything when the database and the pull request's files don't fit:

- **Preview has a migration the pull request doesn't**: when `main` has it, update the branch from `main`. When another open pull request has it, merge that one first. When its pull request was closed unmerged, or removed or renamed it, take it back as below.
- **This pull request edited an applied migration**: undo the edit and add a new migration. When Production doesn't have the migration, you can instead take it back as below, so the edited one is applied in its place.
- **An applied migration was edited, but not by this pull request**: update the branch from `main`. When another open pull request edited it, merge that one first. If the run still stops, Preview has another version than `main`, an older one or one from a closed pull request:
  1. When the `Production migration` run warns about the migration too, correct Production first, as [An edited migration in Production](#an-edited-migration-in-production) says. Then update the branch, or re-run all jobs when `main` didn't change.
  2. If the run still stops, leave the file alone. In Preview's SQL editor, make the schema match the file, which includes removing what only the other version added. Then run the `--status applied` command of that section from an up-to-date `main`, with the Preview project linked, and re-run all jobs.

To take a migration back, in the Preview project only and never one that Production has (when there are several, start with the newest):

1. When it will be applied again, for example corrected, take back every newer one first, since a run refuses a migration older than the newest applied one. When Production has a newer one, leave the newer ones and give this migration's file a timestamp newer than all of them instead.
2. Undo what it did in the dashboard's SQL editor, for example `drop table public.courts;`.
3. With the Preview project linked, remove it from the history: `npx supabase migration repair --status reverted <version> --remote`, with the timestamp Preview applied it under as the version, which is the old one if you renamed the file.
4. Once all are taken back, re-run all jobs of the pull request's `Preview migrations` run. **Re-run failed jobs** skips the check that the run's commit is still the newest one.

When Preview is damaged beyond these cases, [restore a backup](backup-guide.md#restore-a-backup) of it.

### An edited migration in Production

A warning on the `Production migration` run names each migration whose file no longer matches what Production applied. Production keeps the old version, while local and CI databases get the new one, so the tests can prove an access rule that Production doesn't have.

Compare the file with its older versions (`git log -p -- supabase/migrations/<file>.sql`), and find out whether the edit changes the schema:

- **It does**, and Production's schema lacks the change: restore the version Production applied, and make the change in a new migration. Restoring clears the warning.
- **It doesn't**, or Production's schema already matches the file: store the file's SQL in the history, which clears the warning. From an up-to-date `main`, with the Production project linked, run `npx supabase migration repair --status applied <version> --remote`. It changes only the history, never the schema.

### Setting up the workflows

Each database has a GitHub environment of its own, under the repository's Settings, Environments. The `Preview` and `Production` environments belong to Vercel.

1. Create `supabase-preview` and `supabase-production`. In each, under **Deployment branches and tags**, choose **Selected branches and tags** and add only `main`: a workflow changed on another branch then can't read the secret.
2. In each, add the environment secret `MIGRATIONS_DB_URL`: that project's **Session pooler** connection string (Supabase dashboard, **Connect**, port 5432), with the database password filled in and its special characters percent-encoded. The direct connection needs IPv6, which GitHub's runners don't have.
3. In Vercel, under the project's Settings, **Deployment Checks**, add the GitHub check `Production migration`. When the job is renamed, select it there again.

After resetting a database password, update the secret.

## Rolling back

This undoes a bad release, with or without a migration. A rollback points the production domain at an earlier deployment, and [stops later ones from reaching it](https://vercel.com/docs/instant-rollback#undo-a-rollback) until step 4. The bad commit stays on `main` until step 3, and the database stays as it is: when the release also deleted or damaged data, [restore a backup](backup-guide.md#restore-a-backup) once the frontend is back.

1. **Take the frontend back**: on the project's overview page in Vercel, click **Instant Rollback** on the Production Deployment tile, select the previous deployment, and confirm ([Vercel's steps](https://vercel.com/docs/instant-rollback#how-to-roll-back-deployments)). It [doesn't rebuild](https://vercel.com/docs/deployments/rollback-production-deployment). The project is on Vercel's Hobby plan, which can roll back [only to the production deployment right before the current one](https://vercel.com/docs/instant-rollback#who-can-roll-back-deployments). When that one is bad too, for example because another merge followed the bad one, skip to step 3.
2. **Check Production**: open the production domain, and check that the failure is gone and the page lists rows.
3. **Correct `main`**: open a pull request that reverts or fixes the bad commit, and merge it. When the bad commit has a migration, keep its file and follow [Taking a migration back](#taking-a-migration-back).
4. **Release the correction**: if you skipped the rollback, the correction is released as usual, once `Production migration` passes; then check Production, as in step 2. After a rollback, Vercel [stops assigning new deployments to the production domain](https://vercel.com/docs/instant-rollback#undo-a-rollback), so neither the correction nor any other merge reaches visitors by itself.
   1. Wait until `Production migration` passes on the correction's commit. That job still runs on every merge and applies its migrations. Its pass releases no frontend now: a [deployment check](https://vercel.com/docs/deployment-checks) only holds back the automatic assignment until it passes, and the rollback turned that assignment off. Vercel's documentation doesn't say whether promoting by hand waits for the check, so don't rely on it.
   2. On the Production Deployment tile, click **Manage**, select the correction's deployment, and confirm. This promotes it and [turns the automatic assignment back on](https://vercel.com/docs/instant-rollback#undo-a-rollback), so later merges are released as usual.
   3. Check Production again, as in step 2.

### Taking a migration back

A migration that only adds a table is safe to leave in place, so the previous frontend keeps working. If it must go, add a new migration that drops what it added, for example `drop table public.players; drop type public.player_sex;`. Never delete or edit a migration that was applied to Production, also when reverting its pull request: the `Production migration` job fails when the database has a migration that `main` doesn't.
