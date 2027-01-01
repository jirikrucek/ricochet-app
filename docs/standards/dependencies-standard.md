# Dependencies Standard

Rules for a change that picks a library or tool, adds, updates or removes a dependency, vendors a third-party file, or adds a job that installs the repo's dependencies. The [Dependencies Guide](../guides/dependencies-guide.md) says how to carry them out and where their enforcement has gaps.

## Stack

Choose a library or tool from this stack first. A new dependency can be a material decision ([Plan Deviations](../../AGENTS.md#plan-deviations)). [ADR 0001](../adr/ADR0001-adopt-spa-platform-and-core-stack.md) decides the core of the stack.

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
- **Agent skill security scanning**: Cisco skill-scanner
- **Spec-driven development**: OpenSpec

## Lockfile

- **Keep `package-lock.json` in sync with `package.json`.** Change dependencies with `npm install`, `npm uninstall` or `npm update`, and commit both files together. Enforced by `npm ci` in the verification checks, which fails when they differ.

## Licenses

The repository is licensed under AGPL-3.0 ([LICENSE](../../LICENSE), [ADR 0036](../adr/ADR0036-license-the-repository-under-agpl-3-0.md)).

- **Every dependency has a license that may be combined with AGPL-3.0.** Enforced by `npm run licenses:check` for npm packages; the [Dependencies Guide](../guides/dependencies-guide.md#licenses) says what to do when it fails. Enforced by nothing for the [skill scanner](../guides/dependencies-guide.md#skill-scanner)'s Python packages.
- **Every vendored file, such as the skills and the flags, has a license that may be combined with AGPL-3.0.** Enforced by nothing, since a vendored file is in no lockfile: read its license when you add it.

## Bundle size

A new dependency is the usual cause of a bigger bundle. `BUDGET_BYTES` in [`checks/bundleSize.ts`](../../checks/bundleSize.ts) is the most gzipped JavaScript that `dist/index.html` loads at first: its `<script type="module">` and `<link rel="modulepreload">` files.

- **The first-load JavaScript stays within the budget.** Enforced by `npm run bundle:check`, which `npm run verify` and the verification checks run after the build. When it fails, `npm run bundle:report -- --against origin/main` prints, for each package, its minified bytes in `origin/main`, in your tree and the difference, so you can see which one grew; a change that shrinks the total needs the same comparison. Without `--against`, `npm run bundle:report` prints one build.
- **Raising the budget needs a reason in the PR body and a follow-up issue that wins the bytes back.** Enforced by nothing.
- **A change that shrinks the total lowers the budget to its new total, rounded up to the next 10 KB.** Enforced by `npm run bundle:check`, which fails and names the value to set, on a Dependabot or `update-*` PR too.

## Install scripts

- **Approve a dependency's install script only after reading its source in the exact version that needs it**, except `@opencode/cli`'s in the dev container's global installs, for the reason the [Dependencies Guide's known gaps](../guides/dependencies-guide.md#known-gaps) give, and commit the approval with the dependency that brought it. Enforced by `strict-allow-scripts` for the approval, on npm 11.18 or newer only, and by nothing for the reading. The [Dependencies Guide](../guides/dependencies-guide.md#install-scripts) has the steps and the npm version caveat.

## CI jobs

- **A job that installs the repo's dependencies runs `corepack enable npm`**, so it runs the npm `packageManager` pins, except `opencode-review`, for the reason the [Dependencies Guide's known gaps](../guides/dependencies-guide.md#known-gaps) give. Enforced by nothing.
- **An `actions/setup-node` step that must not cache sets `package-manager-cache: false`**, since `packageManager` turns caching on. Enforced by nothing.
