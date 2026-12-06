# ADR 0001: Adopt SPA Platform and Core Stack

- Status: Accepted
- Created: 2026-07-21
- Updated: 2026-12-06

## Context

Ricochet App must run as a single packaged web app across mobile, tablet, desktop, and TV-sized screens. The project also requires long-term maintainability, fast feedback for iterative delivery, and clear FE/BE boundaries.

## Decision

Adopt the following platform-level stack:

- React + TypeScript for the frontend SPA (CSR).
- Vite as the build and development toolchain.
- Supabase as backend platform:
  - PostgreSQL for relational tournament/player data.
  - Auth for user identity and role-aware access.
  - Realtime for live updates (scores, bracket changes).
  - Row-Level Security (RLS) for access control.
- Vercel for deployment and preview environments.
- Vitest for unit/integration tests and Playwright for end-to-end coverage.

## Consequences

- Positive: mature, common technologies with strong ecosystem support.
- Positive: fast local development and test loops.
- Positive: real-time tournament UX without bespoke socket infrastructure.
- Positive: clear path to role-based security with RLS.
- Negative: Supabase feature use (Auth/Realtime policies) requires disciplined schema and policy design.
- Negative: SPA architecture places more responsibility on frontend data and state orchestration.

## Notes

- This ADR defines the baseline platform. Detailed frontend patterns are captured in their own ADRs: routing (ADR 0030), server state (ADR 0031), URL state (ADR 0032), forms (ADR 0033) and the UI system (ADR 0034).
