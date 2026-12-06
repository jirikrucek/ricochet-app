# ADR 0002: Adopt Type-Safe Frontend Architecture

- Status: Superseded by ADR 0030, ADR 0031, ADR 0032, ADR 0033 and ADR 0034
- Created: 2026-07-21
- Updated: 2026-12-06

## Context

Ricochet App has complex flows (player management, tournament setup, live scoring, standings) and will be implemented iteratively with AI-assisted development. We need strong compile-time guardrails, clear module boundaries, and maintainable UI composition.

## Decision

Adopt a type-safe frontend architecture with explicit state boundaries and headless primitives:

- Routing:
  - Use TanStack Router with file-based routes and typed path/search params.
- Server state:
  - Use TanStack Query for fetching, caching, invalidation, optimistic updates, and async state lifecycle.
- Client state:
  - Keep ephemeral/local state in React component state.
  - Prefer Zustand for shared client UI state that should not live in URL or server cache, once a first real use case needs it. It stays uninstalled until then.
- URL state:
  - Keep filters, tabs, and shareable screen state in route search params.
- Forms and validation:
  - Use React Hook Form for form state.
  - Use Zod schemas for runtime validation and static type inference.
- UI system:
  - Use Shadcn UI components with Tailwind CSS and CSS design tokens.
- FE/BE decoupling:
  - React components do not call backend clients directly.
  - Access data via repository/service interfaces and shared contracts.

## Alternatives Considered

- React Router as routing baseline. Rejected: viable, but weaker built-in typed URL/search ergonomics.
- RTK Query as server-state layer. Rejected: viable when Redux is already central, but adds store/middleware overhead for this app's preferred architecture.
- Formik/Yup for forms. Rejected: viable, but lower performance/ergonomics for this stack compared with RHF + Zod.

## Consequences

- Positive: strong type safety across navigation, API interactions, and input validation.
- Positive: better separation of concerns between server state, client state, and URL state.
- Positive: maintainable UI styling through token-based design.
- Positive: easier AI-assisted changes due to predictable patterns and localized responsibilities.
- Negative: requires team discipline to avoid bypassing data access or mixing state layers.
- Negative: adds initial architectural setup overhead versus ad hoc feature coding.

## Notes

- ADR 0017 defines the seam between the UI and Supabase and takes precedence over the "FE/BE decoupling" bullets above: `ui/` components get data through props, features call `data-access/` hooks, and those hooks call `data-access/api/` folders that return domain types, with no separate service layer.
