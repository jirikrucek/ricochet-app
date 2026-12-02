# ADR Review Manifest

- Status: completed
- Review date: 2026-12-01

## Review Summary

ADR review completed for this change. Importing a CSS package the components already assume, and switching its motion off for reduced-motion devices, is a tactical, easily reversed step. It adds no pattern, boundary or technology that later changes must follow, and it departs from no accepted ADR, so no new ADR was written. The rule that future floating components follow is recorded in the design system standard instead.

## In-Force ADRs Reviewed

- ADR 0001: Adopt SPA Platform and Core Stack. Not affected.
- ADR 0002: Adopt Type-Safe Frontend Architecture. Shadcn UI with Tailwind and design tokens stays the styling approach.
- ADR 0009: E2E Tests Do Not Use Pixel Snapshots. The new E2E tests assert computed `animation-name`, not pixels.
- ADR 0015: Shadcn Components Use Base UI Primitives. The classes belong to the Base UI based components, and Base UI waits for exit animations.
- ADR 0016: Modules Own Their Code by Default. Only `src/styles/globals.css` and `src/ui/` are involved.
- ADR 0021 and ADR 0022: Filters panel pattern and native semantics. The **popover** is only restyled in motion.

The other accepted ADRs (0005, 0006, 0008, 0011, 0013, 0014, 0017 to 0020 and 0023 to 0028) do not touch styling or UI primitives. The superseded ADRs 0003, 0004, 0007, 0010 and 0012 were read only as history.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.

## Standards and Guides

- Updated `docs/standards/design-system-standard.md` with the motion rule.
- No guide needed a change.
