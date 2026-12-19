# Dependencies Guide

## Stack

Choose a library or tool from this stack first.

### Tech stack

What the app is written in and runs on.

- **Programming language**: TypeScript
- **Frontend framework**: React (SPA/CSR)
- **Localization**: i18next + react-i18next
- **Routing**: TanStack Router (type-safe, file-based)
- **Server state**: TanStack Query
- **Form state management and validation**: React Hook Form + Zod
- **Design system and styling**: Shadcn UI + Tailwind CSS + CSS design tokens
- **Backend platform**: Supabase (PostgreSQL, Auth, Realtime, RLS)
- **Hosting**: Vercel

### Tool stack

What helps engineer the app, never shipped with it.

- **Package manager**: npm
- **Build tool**: Vite
- **Unit and integration testing**: Vitest
- **E2E testing**: Playwright
- **Static analysis**: ESLint
- **Code formatting**: Prettier
- **Workflow security linting**: zizmor
- **Spec-driven development**: OpenSpec

## Lockfile

Keep `package-lock.json` in sync with `package.json`: change dependencies with `npm install`, `npm uninstall` or `npm update`, and commit both files together. `npm ci` in the verification checks fails when they differ.

## Licenses

The repository is licensed under AGPL-3.0 ([LICENSE](../../LICENSE), [ADR 0036](../adr/ADR0036-license-the-repository-under-agpl-3-0.md)), so every dependency needs a license that may be combined with it. `npm run licenses:check` fails on a package in any tracked `package-lock.json` whose license `checks/licenses.ts` doesn't list as compatible, a package that declares none included. It reads the license each package declares, as the lockfile records it, not the package's files. Vendored files, such as the skills and the flags, are not in a lockfile, so check their license when you add them.

**The check fails**:

1. Read the license the package ships, in the exact version the lockfile names.
2. When it is incompatible, or you can't find one, use another package.
3. When it is compatible and the check can't tell from the lockfile, add `name@version` to `REVIEWED` in `checks/licenses.ts` with what you found.
4. When it is a compatible license the list doesn't have yet, add its SPDX id to the list.

## Install scripts

A dependency's install script runs on `npm ci` and `npm install` only when `allowScripts` in `package.json` approves it. `.npmrc` sets `strict-allow-scripts=true`, so an install that finds a script `allowScripts` doesn't cover fails with `ESTRICTALLOWSCRIPTS` before it runs the script.

**Approve a new script**:

1. Read the script's source in the exact version that needs it.
2. Run `npm install-scripts ls` to list the packages with scripts and their state.
3. Run `npm install-scripts approve <package>` for a script you trust, or `npm install-scripts deny <package>` for one you don't. Each command edits `allowScripts`.
4. Commit the `package.json` change with the dependency that brought the script, and run `npm ci` again to prove it passes.

The approval names the exact version (`unrs-resolver@1.12.2`), so a version bump that keeps the script needs a new approval.

**npm version**: `strict-allow-scripts` needs npm 11.18 or newer; an older npm ignores it without a message, and its install runs every script. `engines.npm` in `package.json` says `>=11.18.0`, so an older npm prints an `EBADENGINE` warning. Node 24.21 and newer, which CI and the dev container install, ship npm 11.19 or newer. Before you rely on the check in a new environment, run `npm -v`.

**npm pin**: `packageManager` in `package.json` names the npm version the repo is built with, and `corepack enable npm` makes `npm` run it, in the dev container image and in each job that installs the repo's dependencies. A new job that installs them does the same. The value has no `+sha512` hash, so Corepack trusts the registry's signature for that version; a hash would need a new value on every npm bump.

`actions/setup-node` reads the field to turn on npm caching, so every step that must not cache sets `package-manager-cache: false`, and a new step does the same.

Known gaps, each on purpose:

- The repo sets no `engine-strict`: the Claude Code cloud sessions run Node 22 with npm 10, and a failed `npm ci` there ends the session (`.github/claude/implement-prompt.md`). Those sessions install without the check.
- The Vercel build doesn't use the pinned npm: it ignores `packageManager` unless Corepack is switched on there, and the repo doesn't switch it on. It runs the npm its Node ships.
- The Node version of the Vercel build is a project setting, not a file in the repo. `npm ci` there enforces the check only on npm 11.18 or newer (Node 24); confirm the setting when you change it.
- The `opencode-review` job doesn't enable Corepack: it holds a secret and checks out the pull request's head, so it keeps the npm its Node ships.
