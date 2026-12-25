# Security Standard

This project exposes a Supabase publishable key to the browser. The browser connects directly to the Data API as the `anon` Postgres role until a user authenticates. PostgreSQL grants control which operations an API role can perform. Row-Level Security (RLS) controls which rows an allowed operation can read or change. See [ADR 0001](../adr/ADR0001-adopt-spa-platform-and-core-stack.md).

## Row-Level Security

- **Enable RLS in the migration that creates each table.** With RLS disabled, any operation granted to the API role can reach every row. An integration test fails when a table in `public` has RLS disabled.
- **A table with RLS enabled and no policies is the safe default** (deny-all). Add policies deliberately, scoped to the narrowest access the feature needs (e.g. `select` only for the row's owner), rather than a broad `using (true)` policy "to get it working." `using (true)` is acceptable only for a `select` policy on data that is public by design, and the migration says so in a comment (as `players` does).
- **Grant API roles only the privileges the feature needs.** Supabase grants `anon` and `authenticated` every privilege on a new table in `public`, so the migration `revoke all`s them and grants back only what the policies allow. A later mistaken `for all` policy then still can't open writes.
- **Prove API writes are authorized.** A write feature needs a narrowly scoped grant and RLS policies for the intended role and rows. Local integration tests must show that an authorized write succeeds and that an unauthorized role or row is refused. The current read-only app checks that both API roles lack write grants.
- **Views and functions must respect RLS.** Every view in `public` sets `security_invoker = true`. A materialized view or a foreign table can't use RLS, so a migration that creates one in `public` revokes all privileges on it from `anon` and `authenticated`. Functions there use `security invoker` and `search_path = ''`, and revoke default grants before granting execution to the roles that need it. An invoker or search-path exception requires maintainer approval recorded in an accepted ADR and a migration comment explaining the need. Add only its exact signature to the integration guard's allowlist. The guard checks `PUBLIC` execution privileges for every function. Use caller text only to select from an allowlist for dynamic SQL.
- **Only values safe to publish go in `VITE_*` variables.** Vite embeds them in the browser bundle. The service-role (secret) key, the database password and any other secret never go in one; `.env.example` lists only public values.
- **Never bypass RLS in client-facing code.** The service-role key (which bypasses RLS) must never be imported into `src/`; it belongs only in trusted server contexts (Supabase Edge Functions, CI), if used at all.
- **Review new tables/policies for reachability, not just presence.** A policy referencing the wrong column (e.g. comparing `id` instead of `owner_id`) can silently grant access to all rows — treat new policies as security-critical code and test them against the abuse case ("can user B read user A's row?"), not just the happy path.

## Releasing a migration

What a migration must respect, so that it can be released as [Releasing a database change](../guides/deployment-guide.md#releasing-a-database-change) says.

- **A migration works with the frontend that is already live.** Production gets it before the new frontend, and keeps it when the frontend is rolled back. To rename or drop something the live frontend uses, add the new form first, and remove the old one in a later pull request. Enforced by nothing.
- **A change whose frontend needs new production data takes two pull requests.** Merge the migration, load the data, then merge the frontend: Vercel releases the frontend as soon as the migration is applied, before anyone can load rows. Enforced by nothing.
- **A migration that Production has is never edited, renamed or deleted.** Correct it with a new migration. Only its `--` comments outside a function body may change. The `Preview migration` status fails on a changed statement or a missing file, but doesn't block the merge.
- **A migration that deletes data says so in the pull request's body.** Whoever merges it then knows to [back up Production](../guides/deployment-guide.md#backing-up-production) first. Enforced by nothing.
