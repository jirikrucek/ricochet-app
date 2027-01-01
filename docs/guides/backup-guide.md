# Backup Guide

How a person takes a full backup of the Preview or the Production database, and [restores one](#restore-a-backup). Supabase's Free plan has no automatic backups, and [asks its users](https://supabase.com/docs/guides/platform/backups) to export their data regularly and keep it off-site.

A person takes and restores a backup on macOS, outside the dev container. An agent never does: both projects are [left to the human](hooks-guide.md#keep-out-of-the-hosted-supabase-projects).

## Set up the Mac

Once per machine:

1. Install Git, Docker Desktop and the Node version that `engines.node` in `package.json` names.
2. Turn on FileVault, since a backup isn't encrypted.
3. Clone the repository on the Mac. It needs no `npm ci`: the scripts get the Supabase CLI through `npx`, in the version `package-lock.json` pins.
4. Log in with `npx supabase login`. The scripts need neither a linked project nor the database password: the CLI creates a temporary login role for the environment's project, and a checkout stays linked to the project it was linked to.

## Take a backup

1. Start Docker Desktop, and check that no `Preview migrations` or `Production migrations` run is in progress: the five dumps run one after the other, so a migration between two of them would leave them not matching.
2. In the main checkout, from an up-to-date `main`, run `npm run supabase:backup -- preview` or `npm run supabase:backup -- production`.
3. [Check the backup](#check-a-backup), and for Production [move it](#keep-and-delete-a-backup).

The script knows each environment's project and starts at once. When an environment moves to another Supabase project, change its ref in `PROJECT_REFS` in `tools/supabase/databaseBackup.ts` and in the unit test beside it, and compare it with the ref in that project's dashboard URL: **Production's ref under `preview` would save private data where agents can read it**.

When a dump fails or is empty, the script says which, removes the folder it started and exits with an error.

To test the script with seed data, start the local stack with `npx supabase start`, then run `npm run supabase:backup -- local`. It also works in the dev container, and saves to `supabase/data/local/backups/`.

## What a backup holds

A folder named by its date and time in UTC, which only the user who ran the script can read:

| File | Holds |
| --- | --- |
| `roles.sql` | The database roles, without their passwords |
| `schema.sql` | The schema: tables, functions, access rules |
| `data.sql` | The rows, those of the `auth` tables included |
| `history_schema.sql`, `history_data.sql` | The migration history, which `production-migrations.yml` and `preview-migrations.yml` compare with the migration files |
| `backup.json` | The environment, the project, the time, and the number of rows of each table |

It leaves out the following. Note these down, or be ready to set them again:

1. The files in Supabase Storage; the backup has only their metadata. The app stores none.
2. Edge Functions.
3. Auth settings, such as sign-in providers and email templates.
4. API keys.
5. Project settings, such as network restrictions and Realtime settings.
6. The root key that decrypts Supabase Vault secrets. The app has none.
7. What a migration adds to a schema Supabase manages, such as `auth`, `storage` or `realtime`, for example a trigger on `auth.users`: `schema.sql` leaves those schemas out. The `auth` and `storage` rows are in `data.sql`. The app has no such migration.
8. Event triggers, such as the one of Supabase's automatic RLS. The app's migrations add none.

## Check a backup

1. `backup.json` is there. The script writes it last, so a folder without it is incomplete, for example after Ctrl+C: delete it.
2. The number of `public.players` rows that the script printed equals the one in the project's Table Editor.

## Keep and delete a backup

| Backup of | Saved in | Then |
| --- | --- | --- |
| Preview | `supabase/data/preview/backups/` | It can stay there |
| Production | `supabase/data/production/backups/` | Move it out of the repository's folders as soon as it is checked |

- **Where to**: an encrypted disk that isn't part of a repository, and off-site too, such as an encrypted external disk. Never the dev container, GitHub or a workflow: the repository is public, and so are the files its workflows save.
- **When to delete it**: once a newer backup is checked, and the release it was taken for is checked too. A backup of Production holds the emails of everyone who has an account, also of those who have deleted theirs since, so don't collect old ones.
- **Agents can read a backup of Preview**, its `auth` tables included, so nobody signs up on Preview with real personal data ([which data goes where](deployment-guide.md#loading-production-data)).

## Take a backup by hand

When the script doesn't work, the same dumps by hand, in the main checkout on the Mac. Take the environment's project ref from `PROJECT_REFS` in `tools/supabase/databaseBackup.ts`, and check that the folder names the same environment.

```sh
umask 077
cli=supabase@$(node -p "require('./package-lock.json').packages['node_modules/supabase'].version")
ref=<project ref>
folder=supabase/data/<preview|production>/backups/$(date -u +%Y-%m-%dT%H-%M-%SZ)
mkdir -p "$folder"
npx --min-release-age=0 $cli db dump --remote=$ref -f "$folder/roles.sql" --role-only
npx --min-release-age=0 $cli db dump --remote=$ref -f "$folder/schema.sql"
npx --min-release-age=0 $cli db dump --remote=$ref -f "$folder/data.sql" --data-only --use-copy -x storage.buckets_vectors -x storage.vector_indexes
npx --min-release-age=0 $cli db dump --remote=$ref -f "$folder/history_schema.sql" --schema supabase_migrations
npx --min-release-age=0 $cli db dump --remote=$ref -f "$folder/history_data.sql" --data-only --use-copy --schema supabase_migrations
```

Check that each command succeeded and that `data.sql` has the players under `COPY "public"."players"`. There is no `backup.json`, so write down the environment and the project's ref beside the files.

## Restore a backup

A restore replaces the whole database: **everything written after the backup is lost**, new users included. Choose the smallest fix that works:

| What went wrong | Do |
| --- | --- |
| A bad release, with the data intact | [Roll back](deployment-guide.md#rolling-back) the frontend, and correct the schema with a new migration |
| A few wrong or deleted rows | Correct them with SQL; look the old values up in the backup's `data.sql` |
| Data lost or damaged beyond that, with the project itself working | Restore into the [same project](#restore-into-the-same-project); a migration that did it needs [more steps](#when-a-migration-did-the-damage) |
| The project is gone or can't be reached | Restore into an [empty project](#restore-into-an-empty-project) |

Before the first restore of Production, do one of Preview, so you have seen the script work.

### Restore into the same project

1. Start Docker Desktop, and check that no `Preview migrations` or `Production migrations` run is in progress and that nobody merges or pushes to a pull request with a migration until you finish.
2. In the main checkout, from an up-to-date `main`, run the script with the environment and the backup's folder, wherever you moved it:

   ```sh
   npm run supabase:restore -- <preview|production> <backup folder>
   ```

3. Compare the project and the date it shows with what you expect, then type the environment's name. Any other answer changes nothing.
4. Continue with [After a restore](#after-a-restore).

The script refuses an incomplete backup and one of another environment. Only the project that `PROJECT_REFS` names for the environment may hold something, and only when the backup came from it: any other must be empty, and the other environment's is always refused. It first [takes a backup](#take-a-backup) of the database as it is now, in the environment's folder, so the restore can be undone with another one; when that fails, it stops. Then it restores everything in one transaction, so an error leaves the database as it was. The exception is a connection lost at the very end, when it may be restored already: run the script again. A new project that it then refuses as not empty has been restored. At the end it compares each table's number of rows with the backup: a table that differs was written to since, or needs a look.

What the backup doesn't hold stays as it is in the same project, an extension or a role added after the backup included. One thing goes: a trigger, a policy or an event trigger outside the app's own schemas that uses a function the restore replaces. The settings of Supabase's own roles, such as `supabase_admin`, are left out, in the same project and in an empty one, since only Supabase may change them. When the backup has a role you created yourself, the script stops with `role … already exists`: drop the role first. The app has none.

To test the script with seed data, run it with `local` and a [backup of the local stack](#take-a-backup). It also works in the dev container.

### Restore into an empty project

1. [Free a project slot](#free-a-project-slot) when both are taken.
2. Create the project in the Supabase dashboard, in the old one's region and with the Postgres major version that `supabase/config.toml` names. Leave automatic RLS off: it adds a function, and the script then refuses the project as not empty. When the old project used Database Webhooks, enable them.
3. Run the script with the new project's ref, from its dashboard URL, as the third argument:

   ```sh
   npm run supabase:restore -- <preview|production> <backup folder> <project ref>
   ```

4. Continue with [After a restore](#after-a-restore).

### When a migration did the damage

A restore to before the migration also takes it out of the history, while its file stays where it was. **The next run of the migration jobs would then apply it again, with the same damage.** When only an open pull request has the migration, make the corrected file the next push to it, re-run none of its jobs before that, then go on with [After a restore](#after-a-restore). When `main` has it, take these steps right after the restore, before anyone merges, pushes to a pull request with a migration, or re-runs a job:

1. When the backup also lacks older migrations, run each one's file in the SQL editor and mark it as in step 2, oldest first.
2. Mark the damaging migration as applied, which runs none of its SQL: with the restored project linked, the `--status applied` command of [An edited migration in Production](deployment-guide.md#an-edited-migration-in-production), for Preview too, with the CLI version that `package-lock.json` pins. Start it with `npx --min-release-age=0 supabase@<CLI version>` instead of `npx supabase`. Here, unlike there, the schema doesn't match the file yet; step 5 corrects that.
3. When a newer migration needs something the damaging one added, run that part of its file in the SQL editor, without the statements that did the damage.
4. Take the steps of [After a restore](#after-a-restore).
5. Correct the schema with a new migration, and check the app again once it is applied. It has to work on both kinds of database: a restored one, which has at most the parts you ran in step 3, and every other one, which has all the changes of the damaging migration. It has to set every access rule of that migration again: the tests can't show that the restored database lacks one, so check them there.

### After a restore

When a migration did the damage, start with [its own steps](#when-a-migration-did-the-damage), or step 1 repeats it.

In the same project:

1. When the backup is older than the newest migration, apply the missing ones: re-run all jobs of the newest `Production migrations` run, or, for Preview, of the `Preview migrations` run of each open pull request with a migration. When no open pull request has one, apply those of an up-to-date `main` to Preview by hand, with the CLI version that `package-lock.json` pins: `npx --min-release-age=0 supabase@<version> db push --remote=<Preview's ref>`.
2. Run the [data scripts](deployment-guide.md#loading-production-data) again that were loaded after the backup.
3. Once the app has accounts, undo what a restore brings back: end all sessions by deleting the rows of `auth.sessions`, have everyone who changed their password or sign-in settings after the backup set them again, and delete the accounts again that were deleted after it. The backup taken before the first run of the restore shows which ones they are; for a new project, only the old project or a newer backup can show them.
4. If automatic RLS was on, check that it still is.
5. Check the app: the players page of the environment's deployment lists rows.
6. For Production, [move every backup](#keep-and-delete-a-backup) taken before the restore out of the repository's folders.

In a new project, first point everything at it:

1. In Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` of the [environment](deployment-guide.md#environment-variables) to the new project's.
2. In GitHub, set the `MIGRATIONS_DB_URL` secret of [its environment](deployment-guide.md#setting-up-the-workflows), `supabase-preview` or `supabase-production`.
3. Change its ref in `PROJECT_REFS`, as [Take a backup](#take-a-backup) says. The older backups can then be restored only into an empty project.
4. Set again what [the backup leaves out](#what-a-backup-holds), such as the Auth settings.
5. Take the steps for the same project above, but redeploy the environment in Vercel before you check the app.

### Free a project slot

The Free plan [allows two projects, and a paused one doesn't count](https://supabase.com/docs/guides/platform/billing-on-supabase). Preview and Production take both slots, so pause one in its project settings: the lost one when the dashboard still lets you, otherwise Preview. While Preview is paused, its deployments show no data and its migration runs fail.

A paused project [can be resumed for a year](https://supabase.com/docs/guides/platform/free-project-pausing). Don't delete the old one before the new one is checked.

### Restore by hand

When the script doesn't work, for example because the backup it takes first fails on a badly damaged database, the same restore by hand, in the main checkout on the Mac. Nothing here checks the target: **compare the ref in the connection string with the one in `backup.json`**, and take a [backup by hand](#take-a-backup-by-hand) first when the database still holds anything.

Copy the **Session pooler** connection string (Supabase dashboard, **Connect**) without its password, so `postgresql://postgres.<ref>@<host>:5432/postgres`. Type the database password after `read`, which doesn't show it.

```sh
folder=<backup folder>
url=<connection string without the password>
read -rs PGPASSWORD
export PGPASSWORD
(echo 'begin;' && cat tools/supabase/emptyDatabase.sql &&
  sed -E '/^ALTER ROLE "(supabase_[^"]*|cli_login_[^"]*|dashboard_user|pgbouncer|pgsodium_key(holder|iduser|maker)|pgtle_admin)" /d' "$folder/roles.sql" &&
  cat "$folder"/{schema,data,history_schema,history_data}.sql && echo 'commit;') |
  docker run --rm -i -e PGPASSWORD -e PGSSLMODE=verify-ca -e PGSSLROOTCERT=/ca.crt \
    -e CA_CERTIFICATES="$(cat tools/supabase/supabase-ca.crt)" \
    postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325 \
    sh -c 'printf %s "$CA_CERTIFICATES" > /ca.crt && exec psql "$@"' \
    psql "$url" -X -q -v ON_ERROR_STOP=1 -f -
unset PGPASSWORD
```

An error leaves the database as it was, with the same exception as for [the script](#restore-into-the-same-project). Don't leave out `emptyDatabase.sql`, not even for an empty project, and don't follow [Supabase's own steps](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) instead: without its part on default privileges, `anon` and `authenticated` get every right on the restored tables. Then compare the number of `public.players` rows with `backup.json`, and go on with [After a restore](#after-a-restore).
