# ADR Review Manifest

- Status: completed
- Review date: 2026-12-02

## Review Summary

ADR review completed for this change. Removing an unused package and the class names that assumed it is a tactical, easily reversed step. It adds no pattern, boundary or technology that later changes must follow, and it departs from no accepted ADR, so no new ADR was written. The rule that future components follow is recorded in the design system standard instead.

## In-Force ADRs Reviewed

- ADR 0001: Adopt SPA Platform and Core Stack. Not affected.
- ADR 0002: Adopt Type-Safe Frontend Architecture. Shadcn UI with Tailwind and design tokens stays the styling approach.
- ADR 0009: E2E Tests Do Not Use Pixel Snapshots. The new E2E tests assert computed `animation-name`, not pixels.
- ADR 0015: Shadcn Components Use Base UI Primitives. The components stay Base UI based; only their class lists lose the animation classes.
- ADR 0016: Modules Own Their Code by Default. Only `src/ui/` is involved.
- ADR 0021 and ADR 0022: Filters panel pattern and native semantics. The **popover** keeps its behaviour.

The other accepted ADRs (0005, 0006, 0008, 0011, 0013, 0014, 0017 to 0020 and 0023 to 0028) do not touch styling or UI primitives. The superseded ADRs 0003, 0004, 0007, 0010 and 0012 were read only as history.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.

## Standards and Guides

- Updated `docs/standards/design-system-standard.md` with the motion rule.
- No guide needed a change.
