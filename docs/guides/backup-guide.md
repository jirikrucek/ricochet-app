# Backup Guide

How a person takes a full backup of the Preview or the Production database. Supabase's Free plan has no automatic backups, and [asks its users](https://supabase.com/docs/guides/platform/backups) to export their data regularly and keep it off-site.

A person takes a backup on macOS, outside the dev container. An agent never does: both projects are [left to the human](hooks-guide.md#keep-out-of-the-hosted-supabase-projects).

## Set up the Mac

Once per machine:

1. Install Git, Docker Desktop and the Node version that `engines.node` in `package.json` names.
2. Turn on FileVault, since a backup isn't encrypted.
3. Clone the repository on the Mac. It needs no `npm ci`: the script gets the Supabase CLI through `npx`, in the version `package-lock.json` pins.
4. Log in with `npx supabase login`. The script needs neither a linked project nor the database password: the CLI creates a temporary login role for the environment's project, and a checkout stays linked to the project it was linked to.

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
npx $cli db dump --remote=$ref -f "$folder/roles.sql" --role-only
npx $cli db dump --remote=$ref -f "$folder/schema.sql"
npx $cli db dump --remote=$ref -f "$folder/data.sql" --data-only --use-copy -x storage.buckets_vectors -x storage.vector_indexes
npx $cli db dump --remote=$ref -f "$folder/history_schema.sql" --schema supabase_migrations
npx $cli db dump --remote=$ref -f "$folder/history_data.sql" --data-only --use-copy --schema supabase_migrations
```

Check that each command succeeded and that `data.sql` has the players under `COPY "public"."players"`. There is no `backup.json`, so write down the environment and the project's ref beside the files.
