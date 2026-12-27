# ADR 0040: Migrations Reach Separate Supabase Projects and Private Data Stays in Production

- Status: Accepted
- Created: 2026-12-26
- Updated: 2026-12-27
- Supersedes: ADR 0037

## Context

Vercel builds a Preview deployment for every pull request and a Production deployment from `main` (ADR 0001). Each reads its Supabase URL and publishable key from Vercel environment variables, so each can point at its own Supabase project. A project shared by both would let the migration of an unmerged pull request change Production.

GitHub workflows apply the migrations, because applying each by hand, twice, made it easy to apply one to the wrong project and left nothing to check that either step was done. A pull request's migration runs on Preview once its checks pass, before anyone has read the SQL. It runs with full rights, so it could open a table to every **visitor**, send rows to an outside server, or show them to the agent that wrote it. Closing the pull request undoes none of this, and exposed data can't be taken back.

ADR 0037 loaded all **production data** into both projects. It accepted that risk because the app shows the data to every **visitor**, and said to weigh it again before the database holds private data. No table holds any yet, so the rule can be set before the first one does.

These facts limit the choice:

- The repository is public, so its Actions logs and the files its workflows save are too. Only collaborators can open pull requests.
- Agents push branches, and a workflow file runs as the branch has it, so a secret any branch can use is a secret any branch can read.
- Agents work with the owner's GitHub login, so GitHub can't tell an agent's approval from the owner's.
- Both Supabase projects are on the Free plan, which has neither Supabase Branching nor automatic backups.

## Decision

Preview and Production deployments use separate Supabase projects. Vercel's Preview environment variables point at the Preview project, and its Production environment variables at the Production project.

- **Preview**: a GitHub workflow applies a pull request's new migrations to the Preview project once its verification checks pass. It runs from `main` and takes only the migration files from the pull request.
- **Production**: a GitHub workflow applies the new migrations on `main` to the Production project on every push. The merge is the approval. Vercel holds the new frontend until the migrations are applied.
- **Credentials**: each workflow connects with that one database's connection string, a secret of a GitHub environment that only `main` may use.
- **Public production data**, which the app shows to every **visitor**: both projects hold it.
- **Private production data**, which is all other **production data**, such as emails, phone numbers or user accounts: only the Production project holds it. It is never loaded or copied into Preview, where a table that holds it in Production gets made-up rows instead.
- **Loading**: a person loads the **public production data** and the made-up rows by hand, with idempotent scripts kept outside Git in a folder per project. No script there holds **private production data**. Agents may read and write the scripts for Preview, and have no access to those for Production.

Tests use neither project; they reach only a local Supabase with **seed data** (ADR 0011).

## Alternatives Considered

- One Supabase project shared by Preview and Production. Rejected: a migration for an unmerged pull request changes Production, and a Preview can't try out a schema change safely.
- All **production data** in both projects, as ADR 0037 had it. Rejected: SQL no one has reviewed could then expose **private production data**.
- A required reviewer on the Preview workflow, so each run waits until a person has read the SQL, instead of keeping **private production data** out or in addition to it. Rejected: SQL can't leak what isn't there, while a review depends on a person spotting the problem and, with the shared login, on a new hook that denies an agent's approval, which would have the gaps the Hooks Guide lists for the existing ones.
- **Seed data** or other made-up rows in every table of the Preview project. Rejected: a Preview would then show different **players** from Production, and that data is public anyway.
- A database per pull request with Supabase Branching. Rejected: it needs the Pro plan, and a branch starts without the **production data**.
- Applying a migration to Production from the open pull request, after an approval. Rejected: Production would hold SQL that isn't on `main`, and keep it when the pull request is abandoned.
- A Supabase access token in CI. Rejected: the connection string is enough, and reaches one database only.
- Starting the Preview workflow from the `pull_request` event. Rejected: the workflow would then run as the pull request's branch has it, so that branch could read the connection string.

## Consequences

- Positive: only SQL that is on `main` reaches Production, and no step of applying a migration depends on someone remembering it.
- Positive: a failed migration leaves the old frontend live.
- Positive: SQL that no one has reviewed can't reach **private production data**.
- Negative, accepted risk: SQL no one has reviewed yet, an agent's included, runs with full rights on Preview and can delete or expose what Preview holds. It is accepted while that is public or made up, and only collaborators can open pull requests.
- Negative: nothing enforces that **private production data** stays out of Preview. It depends on the person who loads the data. The agents' access to the scripts is enforced, with the gaps the Hooks Guide lists.
- Negative: a table with **private production data** shows other rows on a Preview than in Production, so a problem that only the real rows cause shows up in Production first.
- Negative: a migration is live before the frontend that needs it, so it must work with the one before. A frontend that needs new **production data** takes a second pull request.
- Negative: a Production database that can't be reached, such as a paused project, holds back every new frontend, also one without a migration.
- Negative: all open pull requests share the one Preview project, so the unmerged migration of one stops the Preview migrations of the others, and a person repairs Preview after a pull request with a migration is closed unmerged.
- Negative: **public production data** lives in two projects, so each script exists and runs twice, and the two copies can drift if one is missed.
- Follow-up: the change that adds the first table with **private production data** brings its made-up rows for Preview, and decides how the real rows reach Production where no agent can read them.
