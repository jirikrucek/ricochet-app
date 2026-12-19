# Dependencies Standard

Rules for a change that picks a library or tool, adds, updates or removes a dependency, vendors a third-party file, or adds a job that installs the repo's dependencies. The [Dependencies Guide](../guides/dependencies-guide.md) says how to carry them out and where their enforcement has gaps.

## Stack

Choose a library or tool from this stack first. A dependency the plan doesn't name is a material decision ([Plan Deviations](../../AGENTS.md#plan-deviations)). The core of the stack is [ADR 0001](../adr/ADR0001-adopt-spa-platform-and-core-stack.md)'s.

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

- **Keep `package-lock.json` in sync with `package.json`.** Change dependencies with `npm install`, `npm uninstall` or `npm update`, and commit both files together. Enforced by `npm ci` in the verification checks, which fails when they differ.

## Licenses

The repository is licensed under AGPL-3.0 ([LICENSE](../../LICENSE), [ADR 0036](../adr/ADR0036-license-the-repository-under-agpl-3-0.md)).

- **Every dependency has a license that may be combined with AGPL-3.0.** Enforced by `npm run licenses:check` for every package in a tracked `package-lock.json`; the [Dependencies Guide](../guides/dependencies-guide.md#licenses) says what to do when it fails.
- **Every vendored file has a license that may be combined with AGPL-3.0**, such as the skills and the flags. Enforced by nothing, since a vendored file is in no lockfile: read its license when you add it.

## Install scripts

- **Approve a dependency's install script only after reading its source in the exact version that needs it**, and commit the approval with the dependency that brought it. `strict-allow-scripts` fails an install on a script `allowScripts` doesn't cover; nothing enforces the reading. The [Dependencies Guide](../guides/dependencies-guide.md#install-scripts) has the steps.

## CI jobs

- **A job that installs the repo's dependencies runs `corepack enable npm`**, so it runs the npm `packageManager` pins, except the jobs the [Dependencies Guide's known gaps](../guides/dependencies-guide.md#install-scripts) name. Enforced by nothing.
- **An `actions/setup-node` step that must not cache sets `package-manager-cache: false`**, since `packageManager` turns caching on. Enforced by nothing.
