# ADR 0037: Migrations Reach Separate Supabase Projects Through GitHub Workflows

- Status: Superseded by ADR 0040
- Created: 2026-12-25
- Updated: 2026-12-26
- Supersedes: ADR 0013

## Context

Vercel builds a Preview deployment for every pull request and a Production deployment from `main` (ADR 0001). Each reads its Supabase URL and publishable key from Vercel environment variables, so each can point at its own Supabase project. A project shared by both would let the migration of an unmerged pull request change Production.

ADR 0013 gave each its own project and had a person apply every migration by hand, twice. That made it easy to apply one to the wrong project, changed Production before the pull request was merged, and left nothing to check that either step was done. It rejected applying migrations from CI only for the time being, because CI would need Supabase credentials.

These facts limit the choice:

- The repository is public, so its Actions logs and the files its workflows save are too. Only collaborators can open pull requests.
- Agents push branches, and a workflow file runs as the branch has it, so a secret any branch can use is a secret any branch can read.
- Both Supabase projects are on the Free plan, which has neither Supabase Branching nor automatic backups.

## Decision

Preview and Production deployments use separate Supabase projects. Vercel's Preview environment variables point at the Preview project, and its Production environment variables at the Production project.

- **Preview**: a GitHub workflow applies a pull request's new migrations to the Preview project once its verification checks pass. It runs from `main` and takes only the migration files from the pull request.
- **Production**: a GitHub workflow applies the new migrations on `main` to the Production project on every push. The merge is the approval. Vercel holds the new frontend until the migrations are applied.
- **Credentials**: each workflow connects with that one database's connection string, a secret of a GitHub environment that only `main` may use.
- **Data**: both projects hold the **production data**, which a person loads by hand with the same idempotent scripts kept outside Git.

Tests use neither project; they reach only a local Supabase with **seed data** (ADR 0011).

## Alternatives Considered

- One Supabase project shared by Preview and Production. Rejected: a migration for an unmerged pull request changes Production, and a Preview can't try out a schema change safely.
- **Seed data** in the Preview project. Rejected: a Preview would then show different **players** from Production.
- A database per pull request with Supabase Branching. Rejected: it needs the Pro plan, and a branch starts without the **production data**.
- Applying a migration to Production from the open pull request, after an approval. Rejected: Production would hold SQL that isn't on `main`, and keep it when the pull request is abandoned.
- A Supabase access token in CI. Rejected: the connection string is enough, and reaches one database only.
- Starting the Preview workflow from the `pull_request` event. Rejected: the workflow would then run as the pull request's branch has it, so that branch could read the connection string.

## Consequences

- Positive: only SQL that is on `main` reaches Production, and no step depends on someone remembering it.
- Positive: a failed migration leaves the old frontend live.
- Negative, accepted risk: SQL no one has reviewed yet, an agent's included, runs with full rights on Preview, which holds **production data**. It is accepted because only collaborators can open pull requests and the app shows that data to every visitor. Weigh it again before the database holds private data.
- Negative: a migration is live before the frontend that needs it, so it must work with the one before. A frontend that needs new **production data** takes a second pull request.
- Negative: a Production database that can't be reached, such as a paused project, holds back every new frontend, also one without a migration.
- Negative: all open pull requests share the one Preview project, so the unmerged migration of one stops the Preview migrations of the others, and a person repairs Preview after a pull request with a migration is closed unmerged.
- Negative: **production data** lives in two projects, so each script runs twice, and the two copies can drift if one run is missed.
