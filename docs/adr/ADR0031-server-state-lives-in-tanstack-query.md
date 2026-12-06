# ADR 0031: Server State Lives in TanStack Query

- Status: Accepted
- Created: 2026-12-06
- Updated: 2026-12-06
- Supersedes: ADR 0002

## Context

The app shows data that lives in Supabase (ADR 0001), such as players and tournaments. Fetching it brings loading and error states, caching, refetching after a change, and optimistic updates, which would otherwise be written by hand in each screen.

ADR 0002 bundled this decision with six others. One of them, the seam between the UI and the backend, changed (ADR 0017), so ADR 0002 is superseded and each of its decisions that still needs an ADR has its own. This ADR restates the server-state decision, which is unchanged.

## Decision

Use TanStack Query for server state: fetching, caching, invalidation, optimistic updates and the async state lifecycle.

[ADR 0017](ADR0017-data-access-maps-backend-rows-to-domain-types.md) decides where the query hooks live and what they return.

## Alternatives Considered

- RTK Query. Rejected: viable when Redux is already central, but it adds a store and middleware that the app otherwise doesn't need.

## Consequences

- Positive: caching, request deduplication and invalidation come from the library instead of code in each screen.
- Negative: every query needs a key, and a change in the data has to invalidate the right keys, or the screen shows stale rows.
