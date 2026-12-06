# ADR 0030: Route with TanStack Router File-Based Routes

- Status: Accepted
- Created: 2026-12-06
- Updated: 2026-12-06
- Supersedes: ADR 0002

## Context

Ricochet App is a single-page app (ADR 0001) with many screens: player management, tournament setup, live scoring and standings. It is built iteratively with AI-assisted development, so a wrong link or a misspelled URL param should fail at compile time rather than at run time.

ADR 0002 bundled this decision with six others. One of them, the seam between the UI and the backend, changed (ADR 0017), so ADR 0002 is superseded and each of its decisions that still needs an ADR has its own. This ADR restates the routing decision, which is unchanged.

## Decision

Use TanStack Router for client-side routing:

- Routes are file-based: each route is a file under `src/routes/`, and `@tanstack/router-plugin` generates the route tree from them.
- Path params and search params are typed, so links, navigations and param reads are checked by TypeScript.

[ADR 0032](ADR0032-shareable-view-state-lives-in-route-search-params.md) decides which state goes into search params.

## Alternatives Considered

- React Router. Rejected: viable, but its built-in support for typed URLs and search params is weaker.

## Consequences

- Positive: a broken link or a wrong param type is a type error.
- Negative: the route tree is generated into `src/routeTree.gen.ts`, which is gitignored, so `npm run build` has to run before `npm run typecheck`.
