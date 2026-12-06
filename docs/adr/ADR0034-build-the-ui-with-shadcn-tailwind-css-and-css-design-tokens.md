# ADR 0034: Build the UI with Shadcn, Tailwind CSS and CSS Design Tokens

- Status: Accepted
- Created: 2026-12-06
- Updated: 2026-12-06
- Supersedes: ADR 0002

## Context

The app needs a component system and a styling approach that keep the UI consistent as screens are added, and that are easy to change with AI-assisted development.

ADR 0002 bundled this decision with six others. One of them, the seam between the UI and the backend, changed (ADR 0017), so ADR 0002 is superseded and each of its decisions that still needs an ADR has its own. This ADR restates the UI-system decision, which is unchanged.

## Decision

Build the UI with Shadcn UI components, styled with Tailwind CSS and CSS design tokens:

- Shadcn components are generated into `src/ui/` and live in the repository. [ADR 0015](ADR0015-shadcn-components-use-base-ui-primitives.md) decides which primitives they are built on.
- The design tokens are defined in `DESIGN.md` and implemented in `src/styles/`. Components use them through Tailwind classes, as the [Design System Standard](../standards/design-system-standard.md) says.

## Alternatives Considered

- Unknown: no alternatives were recorded when this decision was made.

## Consequences

- Positive: styling stays maintainable because colours, type and spacing come from tokens.
- Negative: every component and screen depends on Shadcn and Tailwind, so replacing either means rewriting the UI.
