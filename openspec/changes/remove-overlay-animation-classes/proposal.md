## Why

The Shadcn **popover**, select list and tooltip carry classes such as `animate-in`, `fade-in-0` and `zoom-in-95`, but `tw-animate-css`, the package that defines them, is installed and never imported. Tailwind generates no rules for those classes, so every floating panel opens and closes at once, though its class list says it animates, and the next `shadcn add` will assume the classes work. The maintainer decided on issue #217 that overlays do not animate, so the dead package and the dead classes go.

## What Changes

- `tw-animate-css` is removed from `package.json` and `package-lock.json`.
- The `animate-*`, `fade-*`, `zoom-*` and `slide-in-from-*` classes are removed from `src/ui/popover.tsx`, `src/ui/select.tsx` and `src/ui/tooltip.tsx`, including `data-[align-trigger=true]:animate-none`, which only switched those classes off for the item-aligned select list, with the `data-align-trigger` attribute it read and the `duration-100` class that only timed them.
- A unit test fails when a class from `tw-animate-css` comes back into `src/ui/`, for example after a `shadcn add`.
- The design system standard records the rule: floating panels appear and disappear at once, and `tw-animate-css` is not used.
- E2E tests prove the **popover**, the tooltip and the select list run no animation when they open. The behaviour a **visitor** sees does not change.

## Capabilities

### New Capabilities

- `app/overlay-motion`: the **popover**, the tooltip and the select list open and close at once, without animation.

### Modified Capabilities

None. The `players/player-overview` requirements say where the **filters panel** appears, not how it moves.

## Impact

- **Code:** `src/ui/popover.tsx`, `src/ui/select.tsx`, `src/ui/tooltip.tsx` (class lists only).
- **Tests:** new E2E spec `tests/e2e/app/overlay-motion.spec.ts`; new guard in `src/styles/designTokens.unit.test.ts`.
- **Docs:** `docs/standards/design-system-standard.md`.
- **Dependencies:** `tw-animate-css` removed from `package.json` and `package-lock.json`.
- **Unchanged:** the **sheet**, which uses transitions, and the `animate-pulse` loading skeleton, which Tailwind itself provides.

## Out of Scope

- Animating other components, such as the **sheet**.
- Other Shadcn defaults this project has not wired up.
- Importing `tw-animate-css` (the "animate" option the issue offered; the maintainer first chose it, then reversed the decision).

## Traceability

- Issue: [#217, Wire up or remove tw-animate-css so the overlay animation classes take effect](https://github.com/jirikrucek/ricochet-app/issues/217)
- Decision: [maintainer's reply "Don't animate"](https://github.com/jirikrucek/ricochet-app/issues/217#issuecomment-7357769232), which replaces the earlier "Animate" and "A" replies.
