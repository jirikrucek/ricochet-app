## Context

`src/ui/button.tsx` is the Shadcn Button on Base UI (ADR 0015). Its `outline` and `ghost` variants use `hover:bg-muted` and `aria-expanded:bg-muted`. The Shadcn mappings in `src/styles/globals.css` define `--color-muted-foreground` but not `--color-muted`, so `bg-muted` is the design system's gray text colour `#6a6a6a`. `pagination.tsx` (page links), `sheet.tsx` (close button) and the Retry button in `PlayerOverview.tsx` reuse these variants. Other hover fills already use `bg-accent`, which maps to `--color-surface-strong`. The `secondary` variant's hover uses `var(--secondary)` and `var(--foreground)`, which this theme does not define.

## Goals / Non-Goals

**Goals:**
- A hovered or expanded `outline` or `ghost` button has ink text on `--color-surface-strong`.
- A later `shadcn add` cannot bring `bg-muted` back unnoticed.

**Non-Goals:**
- Defining a background `--color-muted`, or renaming tokens, which `DESIGN.md` owns.
- A hover axe check for every page.

## Decisions

- **Use `bg-accent` in the variants.** It is already the hover fill of `ListFilters` and `AppliedFilterChips`, and its text pair `accent-foreground` is ink. Alternative: define `--color-muted` as a light surface. Rejected, because `text-muted` is the design system's caption colour and one name cannot be both.
- **Fix the `secondary` hover with `hover:bg-accent`.** The `color-mix` refers to variables this theme lacks, so it never renders. `secondary` is unused, and `bg-accent` is the closest valid hover.
- **Guard in the existing token unit test.** `src/styles/designTokens.unit.test.ts` already guards the theme against Shadcn defaults, so it also fails on `bg-muted` in `src/ui/`. Alternative: an ESLint rule. Rejected as a heavier tool for one class name.
- **Cover the behaviour with E2E scenarios.** A computed-style assertion on hover is the only check that sees the resolved colour; contrast is calculated from the two computed colours in the test.

## Risks / Trade-offs

- [`shadcn add` of a component that uses `bg-muted` outside `src/ui/button.tsx`] -> the unit test scans all of `src/ui/`.
- [A one-off Shadcn upgrade re-adds the variant classes] -> the same unit test fails.

## Migration Plan

None. A class change ships with the next deploy and reverts with it.

## Open Questions

None. No in-force ADR needs revisiting.
