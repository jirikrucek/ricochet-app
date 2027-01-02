# Project Structure Standard

The app is one npm package with its `package.json` and `src/` at the repository root. CI tooling may use isolated manifests and lockfiles under [ADR 0035](../adr/ADR0035-keep-one-app-package-and-isolate-ci-tools.md).

Place every file in the folder its scope below allows, and respect the import rules. They are enforced by `eslint-plugin-boundaries` (see [Enforcement](#enforcement)) — a violation fails `npm run lint`.

This standard uses the terms domain, module, feature and shared code as defined in [`glossary/technical.md`](../../glossary/technical.md).

## Principles

- **Backend first.** Rules that must be trusted (permissions, integrity, scoring, brackets, ranking points) live in Supabase: RLS, constraints, Postgres functions and views, or Edge Functions. Client code can be read and changed by the user, so client checks only give quick feedback ([ADR 0018](../adr/ADR0018-trusted-business-rules-live-in-the-backend.md)).
- **Module first.** Code starts in its module. It moves to `src/shared/` only when a second module, or `app`, needs it ([ADR 0016](../adr/ADR0016-modules-own-their-code-by-default.md)).
- **One term, many representations.** A glossary term means the same in every module, but each module defines its own type with the data it needs. If a module adds real meaning to a term, that meaning gets its own glossary term.
- **Lists page in the backend.** Filtering, sorting and paging a list happen in Supabase, and the browser receives one page and the total. The page size is one constant for the whole app (`itemsPerPage` in `src/config/pagination.ts`), never view state ([ADR 0020](../adr/ADR0020-lists-are-filtered-sorted-and-paged-in-the-backend.md)).
- **Thin routes.** A route maps a URL to a feature and validates its search params. The logic belongs to the feature. A minimal static placeholder, such as a section heading, may render in the route until the section has a feature.
- **Folders on demand.** A folder is created with its first file. The layout below lists folders that don't exist yet because their rules are already defined.

## Folder layout

```text
ricochet-app/
├── public/                     # Static assets served as-is (favicon) — not imported by code
├── src/
│   ├── main.tsx                # Entry point
│   ├── router.tsx              # Router instance
│   ├── routeTree.gen.ts        # Generated and gitignored — do not hand-edit
│   ├── vite-env.d.ts
│   │
│   ├── routes/                 # TanStack Router file-based routes
│   ├── app/                    # App shell, built once
│   │   ├── AppProviders.tsx
│   │   ├── AppErrorBoundary.tsx
│   │   └── layout/             # Global chrome: TopNav, AppFooter, language selector
│   ├── modules/
│   │   └── <module>/
│   │       ├── features/
│   │       │   └── <feature>/  # Orchestration of one use case and its hooks
│   │       ├── ui/             # Components that get their data through props
│   │       ├── data-access/    # Query hooks
│   │       │   └── api/        # Backend calls, row types, mappers
│   │       └── domain/         # Domain types, their schemas, pure helpers
│   ├── shared/                 # Used by two or more modules, or by a module and app
│   │   ├── ui/
│   │   ├── data-access/
│   │   │   └── api/
│   │   └── domain/
│   ├── ui/                     # Shadcn primitives and cn
│   ├── db/                     # Supabase client, generated database types, RLS test
│   ├── lib/                    # Third-party setup: Sentry, i18next, QueryClient
│   ├── config/                 # App settings, fixed or chosen by the visitor
│   ├── locales/                # Translations and the list of supported languages
│   ├── styles/                 # Tailwind directives and CSS design tokens (globals.css)
│   └── assets/                 # Bundler-processed static assets (brand/, flags/)
│
├── supabase/                   # Migrations, seed.sql, config.toml, and backend business logic
├── tests/
│   ├── e2e/                    # Playwright specs, their shared fixture (fixtures.ts) and the helpers every list's specs share (listOverview.ts)
│   │   └── internals/          # Internals tests: how the app or its test setup is built, covered by no spec scenario
│   └── support/                # Test tooling that tests, test configs and test scripts use: local Supabase env helpers for Vitest and Playwright, the start step the test scripts run, the runner that gives an E2E run its own network, the Sentry envelope reader
├── checks/                     # Repository checks that enforce the rules in AGENTS.md, run by npm scripts or CI, with their unit tests: the spec scenario coverage check, the doc reference check and its duplicate passage check, the skills guide check, the Rules table budget check, the triage covers check, the workflow split check, the branch, commit and pull request title conventions checks, the dev container lockfile and reserved ports checks, the dependency license check, the migration order check, the first-load JavaScript budget check, the `npm run verify` runner, its list of checks and the record of its outcome
├── tools/                      # Code that extends a tool, one folder per tool: the ESLint rules behind `project/source-imports` and `project/design-tokens`, the Prettier plugin for Markdown, the headers `vite preview` serves, the plugin that compiles `cn`'s merge tables, the `bundle:report` command that attributes a build's bytes to packages and compares them with a base, the `worktree:add` and `worktree:remove` commands around `git worktree` and the E2E port they give a worktree, the `checklist:tick` and `pr:checks` commands around `gh api` that edit an issue's workflow checklist and read a PR's checks, the `supabase:backup` and `supabase:restore` commands around `supabase db dump` and `psql`, with Supabase's CA certificates, the `skills:scan` command that scans the agent skills, with its image and policy
├── evals/                      # The review lens eval, run by `npm run eval`: its runner, harness adapters, grader and their unit tests, the cases in cases/, and the gitignored stored runs in runs/
├── .agents/                    # Agent setup shared by every agent: skills/, and hooks/ with the agent hooks and their unit tests
├── glossary/                   # Domain and technical terms
├── docs/
└── openspec/
```

Config files (TypeScript, ESLint, Vite, Vitest, Playwright, `components.json`, `vercel.json`) sit at the repository root. `tsconfig.app.json` covers the app; `tsconfig.node.json` covers what runs in Node: tests, `tests/support/`, `checks/`, `tools/`, `evals/`, `.github/scripts/`, `.agents/hooks/` and the `*.config.ts` files. `tsconfig.json` references the two and repeats the `@/` path for the shadcn CLI ([ADR 0025](../adr/ADR0025-type-check-app-and-node-code-with-separate-configs.md)).

Unit and integration tests stay colocated with the source they test (`*.unit.test.ts`, `*.integration.test.ts`), the unit test of a workflow script beside it in `.github/scripts/`, and that of an agent hook beside it in `.agents/hooks/`. Only Playwright e2e specs live under a separate `tests/e2e/` folder. A check that enforces a repository rule, rather than testing app code, goes in `checks/`, even when it is written as a unit test. The unit test of a customization in `tools/` sits beside it in `tools/<tool>/`, and that of a part of the review lens eval beside it in `evals/`.

Any layer can have subfolders to organize its code, such as `domain/types/` or `domain/utils/`. They carry no import rules of their own: lint checks the layer as a whole. Add them when a folder grows, not before. The exception is `data-access/api/`, which is a layer of its own.

## What belongs in `tools/`

`tools/<tool>/` holds code that extends or replaces what a tool does, such as a plugin, a custom rule or a function the tool's config calls to compute a setting, with its unit test beside it. The tool's config file imports it, or, for a tool with no config file such as `git`, an npm script runs it. It also holds the image and policy of a tool that such a script runs in Docker, as in `tools/skill-scanner/`.

- **Plain configuration stays in the config file**: rule options, selectors, policies such as `boundaries/dependencies`, and inline callbacks such as Vite's `manualChunks`.
- **A file whose location its tool or an accepted ADR dictates stays**: `.husky/`, `openspec/schemas/` and `tests/support/localSupabaseEnv.ts` ([ADR 0011](../adr/ADR0011-tests-reach-only-a-local-supabase-with-seed-data.md)).
- **Setup and helpers for tests stay in `tests/support/`**, such as the Vitest and Playwright global setups. **Scripts that run in a workflow stay in `.github/scripts/`**, repository checks in `checks/`, and the review lens eval in `evals/` ([Evals Guide](../guides/evals-guide.md)).

## Folder responsibilities

A module's layers and their counterparts in `src/shared/` hold the same kind of code. They differ only in how many modules use it.

| Folder | Scope & allowed artifacts |
| :--- | :--- |
| `features/<feature>/` | The orchestration of one use case: the component a route renders, and the hooks that handle its URL, focus and other flow. It connects `ui/`, `data-access/` and `domain/`, and is the only layer that reaches its module's `data-access/`. |
| `ui/` | Components, their prop types, and form schemas. Components get data through props and call no backend code. Hooks that serve only these components go here too. |
| `data-access/` | TanStack Query hooks with their query keys and cache settings. This is what features use to reach the backend. |
| `data-access/api/` | Code that talks to the backend (Supabase, a REST API): queries, row and DTO types, and mappers. A mapper turns a row into a domain type and validates it with that type's schema, so the rest of the app never sees rows ([ADR 0017](../adr/ADR0017-data-access-maps-backend-rows-to-domain-types.md)). Only `data-access/` hooks call it. No React, TanStack or i18next. |
| `domain/` | The module's representation of glossary terms: domain types, the Zod schemas they are inferred from, those schemas' constants (e.g. `playerSchema` → `Player`, `sexes`), and pure helpers (e.g. `formatTournamentDates`). Knows nothing about storage: no column names. Pure: no React, TanStack, i18next or `fetch`. Trusted rules don't belong here; see Backend first. |
| `src/routes/` | Route definitions and search param validation. Routes import the screen from a feature and its search schema from a module's `domain/`. |
| `src/app/` | The app shell: provider wiring, global layout chrome, and the error boundary. It composes features but owns none of their logic. |
| `src/shared/` | `ui/`, `data-access/` and `domain/`, for code two or more modules use, or a module and `app`. Nothing else goes here. |
| `src/ui/` | Shadcn primitives and `cn`, whose merge tables the build generates into the gitignored `cnTables.gen.ts`. Domain-agnostic — must work with any product, not just Ricochet. |
| `src/db/` | The Supabase client, the generated `supabase.types.ts`, and the row-level security test. Only the `data-access/api/` folders import it. |
| `src/lib/` | Third-party tools configured once at startup (e.g. `sentry.ts`, `i18n.ts`, `queryClient.ts`). A configured REST client belongs in `data-access/api/` instead. |
| `src/config/` | App settings with no better owner: fixed ones, such as the page size every list uses, and ones the visitor chooses and the browser stores, such as the personalization decision in `personalization.ts`. |
| `src/locales/` | One translation file per language, `resources.ts`, and `languages.ts` (supported languages and their metadata). |
| `src/styles/` | Tailwind theme tokens and global CSS. No JS/TS other than the unit tests that check the stylesheet. Components use tokens through Tailwind classes. |
| `src/assets/` | Static files imported by code and processed by the bundler (as opposed to `public/`, which is copied verbatim). |

Server data belongs to TanStack Query ([ADR 0031](../adr/ADR0031-server-state-lives-in-tanstack-query.md)), and shareable view state belongs to the URL ([ADR 0032](../adr/ADR0032-shareable-view-state-lives-in-route-search-params.md)). Where client UI stores go is decided when the first real use case appears.

### Choosing between folders

- **`features/` or `ui/`?** If it loads data, reads the URL or coordinates a flow, it belongs to a feature. If it renders what its props say, it belongs in `ui/`.
- **Where does a hook go?** A hook that talks to the backend goes in `data-access/`. A hook that orchestrates one use case goes in its feature. Any other hook goes in `ui/`. A flow hook that features of two modules share, such as `useCanonicalPage`, goes in `src/shared/ui/`.
- **`domain/` or `data-access/api/`?** A domain type and its schema go in `domain/`. A shape that exists only because of the backend, such as a row, goes in `data-access/api/`.
- **`domain/` or `ui/`?** A schema that defines what something is goes in `domain/`. A schema for one form goes next to that form.
- **`domain/` or the backend?** If the result must be trusted, it belongs in Supabase. If it only decides how something looks or which view is shown, it can stay in `domain/`.
- **`lib/` or `config/`?** If it sets up a third-party tool, it goes in `lib/`. If it is a setting, fixed or chosen by the visitor, it goes in `config/`.

## Imports

Inside `src/`, import a file in the same folder or below it with `./` (`./PlayerTable`). Import anything else with the `@/` alias (`@/modules/players/domain/types/player`). Never use `../`. ESLint enforces this (`no-restricted-imports`).

## Import rules

"Own" means the same module. Files can also import others in the same layer, and any layer can import from `assets/`.

| Layer | May import |
| :--- | :--- |
| `routes` | `app`; any module's `features`, `domain` |
| `app` | any module's `features`; `shared/ui`, `shared/data-access`, `shared/domain`; `ui`, `lib`, `config`, `locales/languages.ts` |
| Module `features` | own `ui`, `data-access`, `domain`; `shared/ui`, `shared/data-access`, `shared/domain`; `ui`, `config`, `lib/sentry.ts`, `locales/languages.ts` |
| Module `ui` | own `domain`; `shared/ui`, `shared/domain`; `ui`, `config`, `locales/languages.ts` |
| Module `data-access` | own `data-access/api`, `domain`; `shared/data-access`, `shared/domain`; `config`, `lib/sentry.ts` |
| Module `data-access/api` | own `domain`; `shared/data-access/api`, `shared/domain`; `db`, `config` |
| Module `domain` | `shared/domain` |
| `shared/ui` | `shared/domain`; `ui`, `config`, `locales/languages.ts` |
| `shared/data-access` | `shared/data-access/api`, `shared/domain`; `config`, `lib/sentry.ts` |
| `shared/data-access/api` | `shared/domain`; `db`, `config` |
| `shared/domain` | nothing else |
| `lib` | `config`, `locales` |
| `ui`, `db`, `config`, `locales` | nothing else |
| `styles` | nothing else; only `main.tsx` imports it |

`main.tsx` and `router.tsx` start the app and sit outside these rules.

Rules of thumb:

- **Modules never import other modules, and features never import other features.** Code that a second module needs moves to `src/shared/`, and code that a second feature needs moves to the module's `ui/`, `data-access/` or `domain/`. Only `routes` and `app` work across modules.
- **Only features reach a module's `data-access`.** A `ui` component that needs backend data gets it through props, or the code that needs it becomes a feature. `routes` go through a feature, and `app` can also use `shared/data-access`.
- **Only `data-access` hooks reach `data-access/api`.** A feature calls `usePlayersPage`, never `fetchPlayersPage`, because the hook owns the query key and cache settings.
- **Only `db` and the `data-access/api` folders import `@supabase/supabase-js`.** Supabase Auth, Realtime and Storage calls follow the same path as queries.
- **`domain` and `data-access/api` don't use React.** They also don't use TanStack or i18next. `domain` doesn't call `fetch` either.
- **Components get translations from `useTranslation`, not from `lib/i18n`.** Calling `i18n.t()` directly doesn't re-render a component when the language changes. Likewise, use `useQueryClient`, not `lib/queryClient`.
- **Features and `data-access` hooks import only `sentry.ts` from `lib`.** Failed queries and mutations are already reported by the shared `QueryCache` and `MutationCache`. Report only what they can't see, such as a dropped Realtime channel or a failure the code handles itself.
- **Only `app` records the visitor's decision.** Any layer that may import `config` can call `readDecision` from `personalization.ts`, but only the consent UI in `app` imports `saveDecision`, so no module approves for the visitor. ESLint rejects a named import of it in every layer except `app` and `config`. It misses less direct routes, such as `import *`, a dynamic import, or a re-export from another file in `config/`, so review has to catch those.
- **`src/ui` stays generic.** A component that needs app or domain knowledge belongs in a module's `ui/` or in `shared/ui/`.
- **Tests of features and `ui` components may import `lib/i18n`.** They render with the configured i18n instance. This is the only test-specific exception.

## Enforcement

The import rules are enforced by [`eslint-plugin-boundaries`](https://github.com/javierbrea/eslint-plugin-boundaries) ([ADR 0024](../adr/ADR0024-folder-boundaries-are-enforced-by-eslint.md)) through the `boundaries/dependencies` policy in `eslint.config.mjs`, which is the source of truth for what is allowed. Change the rules and the policy together, and update the table above to match.

- Each module layer is its own element (`module-features`, `module-ui`, ...), captured per module, so another module's files match no policy. `module-features` is also captured per feature.
- `boundaries/no-unknown-files` rejects a TypeScript file outside every element, so a new top-level folder, a new folder in a module or in `src/shared/`, or a loose file in a module root fails until it is added to this standard and the policy. Only `src/main.tsx`, `src/router.tsx`, `src/routeTree.gen.ts` and `src/vite-env.d.ts` are exempt.
- `assets/` has no element, because unclassified imports aren't checked. This is what lets every layer use it.
- ESLint rejects aliases for sibling and child imports, parent-relative imports (including dynamic imports), and `console.*` in `src/`. See [Imports](#imports).
- `domain/` and `data-access/api/` reject static and dynamic imports of React, TanStack and i18next. ESLint also rejects the `fetch` global and property access to `fetch` in `domain/`.
