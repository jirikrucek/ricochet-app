# Git Guide

How to work with git in this repository.

## Commits

Every commit message follows [Conventional Commits](https://www.conventionalcommits.org/): the history and the PR list then show each change's type and scope in their first words, in a form tools can filter. `npm run conventions:check` checks each commit of the branch, and `.github/workflows/pr-title.yml` checks the PR title.

## Branches

Every branch follows [Conventional Branch](https://conventionalbranch.org/), so its name shows its change's type and issue and leads back to its issue without opening it. Name a change's branch `<type>/<issue number>-<short-description>`, e.g. `chore/276-push-workflow-branch`, with the `<type>` the [Triage Guide](triage-guide.md#type) maps the issue's type label to. `npm run conventions:check` checks the name, except on Dependabot's branches.

## Worktrees

A local session works in a git worktree of its own ([AGENTS.md](../../AGENTS.md#2-branch)), so several sessions can each keep their own branch and run `npm run verify` at the same time. Create one, on a new branch off `origin/main`, with:

```sh
npm run worktree:add -- <branch>   # e.g. chore/407-worktrees-per-session
```

It creates the worktree beside the main checkout, in a folder named after the checkout and the branch, `/` as `-` (`/workspaces/ricochet-app-chore-407-worktrees-per-session` in the dev container), so ESLint, Vitest and Prettier in the main checkout never scan it. It runs `npm ci`, copies the main checkout's `.env.local` when there is one, with a URL of the main checkout's local Supabase API moved to the worktree's, and links `.playwright-browsers` to the main checkout's, so `npm run verify` needs no other setup there. If a step fails, it prints how to remove what it made.

Each worktree gets a slot from 1 to 9, the lowest no other worktree holds (two runs started together take turns, so each gets its own), and `tools/git/worktreeEnv.ts` writes it, as `WORKTREE_SLOT`, and the settings below to the worktree's gitignored `supabase/.env.local`:

- **Its own Supabase stack**: the worktree's folder name as `SUPABASE_PROJECT_ID`, shortened with a hash to the 40 characters the Supabase CLI keeps, so its Docker containers and volumes are its own, and every port in `supabase/config.toml` plus 100 per slot (slot 1 serves the API on `54421` and the database on `54422`). The Supabase CLI reads this file on every command run in the worktree, so `npx supabase start`, `status` and `db reset` there reach only its stack, and `tests/support/localSupabaseEnv.ts` finds it with no change. The stack starts on the worktree's first `test:integration` or `test:e2e` run.
- **Its own E2E port**: `4173` plus the slot, read by `playwright.config.ts`. `E2E_PORT` in the environment still wins.

The main checkout has no such file, so it keeps the `ricochet-app` stack, its ports in `supabase/config.toml`, and `4173`.

A Claude Code session then moves into the worktree with `EnterWorktree`, passing its path, so its shell works there and the [fast checks hook](hooks-guide.md#run-the-fast-checks) checks it. Claude Code asks you to approve the move, as the worktree sits outside the checkout. A session already in another worktree leaves it first with `ExitWorktree` and `action: "keep"`, and does the same before it removes the worktree it is in.

Any other agent, and a Claude Code session that could not move, starts each command it runs in a worktree with `cd <worktree path> &&`, because a shell that resets its working directory between calls, as the Bash tool of a coding agent does, returns to the main checkout, and a command without the `cd` then works on the main checkout and its `main` branch. The hook still checks the folder the session runs in, which the `cd` doesn't change.

In an agent's sandbox, some worktree commands fail: see the Harness Guide's [Commands that need to leave the sandbox](harness-guide.md#commands-that-need-to-leave-the-sandbox).

Remove a worktree with:

```sh
npm run worktree:remove -- <branch>   # or its path; --force also drops uncommitted changes
```

It stops the worktree's Supabase stack with `npx supabase stop --no-backup`, which deletes its Docker containers and volumes, then runs `git worktree remove`, which deletes the folder with its gitignored files, the copied `.env.local` included. It stops only the project `worktree:add` derived from the worktree's folder, never another worktree's or the main checkout's. It keeps the branch: delete it with `git branch -D <branch>`. Step 11 (Merge) of the [Change Workflow](../../AGENTS.md#change-workflow) runs both once the PR is merged. Removing a worktree with `git worktree remove` alone leaves its stack running: find it in `docker ps` as `supabase_db_<id>`, and stop it with `npx supabase stop --no-backup --project-id <id>`.

A worktree's `.git` file holds a path that contains the branch name, `/` as `-`. A bulk text replacement that matches part of the branch name rewrites that path, and every git command in the worktree then fails because the file no longer points to a valid repository. List the files of a bulk edit with `git grep -l`, which reads tracked files only, and not with a recursive `grep` or `find`.
