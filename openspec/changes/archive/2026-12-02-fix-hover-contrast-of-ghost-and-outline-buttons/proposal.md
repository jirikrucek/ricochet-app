## Why

A **visitor** who hovers a page link, Previous / Next or the Retry button on the **player overview** sees ink text on a mid-gray fill, about 2.9:1, below the 4.5:1 that WCAG AA asks for. Shadcn's `bg-muted` resolves to this theme's gray text colour (`--color-muted`, `#6a6a6a`), because the Shadcn mappings never define a background `muted`. The E2E accessibility check never hovers, so nothing catches it.

## What Changes

- The hover and expanded fill of the `outline` and `ghost` button variants becomes `bg-accent` (`--color-surface-strong`), so ink text on it has AA contrast.
- The unused `secondary` variant's hover no longer refers to `--secondary` and `--foreground`, which this theme does not define.
- `docs/standards/design-system-standard.md` states that in this theme `muted` is a text colour, so hover fills use `accent`.
- A unit test fails on `bg-muted` in `src/ui/`, so a later `shadcn add` cannot bring it back.
- A hovered page link and a hovered Retry button keep AA contrast, checked by new E2E scenarios.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `players/player-overview`: a new requirement says that hovered controls keep their text at AA contrast.

## Impact

- **Code:** `src/ui/button.tsx` (shared by `src/ui/pagination.tsx`, `src/ui/sheet.tsx` and the Retry button in `PlayerOverview.tsx`).
- **Tests:** `src/styles/designTokens.unit.test.ts` and new E2E scenarios in `tests/e2e/players/`.
- **Docs:** the `player-overview` spec and `docs/standards/design-system-standard.md`.
- **Unchanged:** the design tokens, `DESIGN.md`, the URL, the backend and the dependencies.

## Out of Scope

- Hover-state axe checks in the whole E2E suite.
- Other Shadcn tokens that may clash with the design system's names.
- A hover E2E scenario for the sheet's close button, which `bg-accent` fixes with the same class change.

## Traceability

- Issue: [#211, Fix the contrast of hovered ghost and outline buttons](https://github.com/jirikrucek/ricochet-app/issues/211)
- Grilling: not run, because the session is unattended and the issue states the decisions.
