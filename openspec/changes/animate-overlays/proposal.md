## Why

The Shadcn **popover**, select list and tooltip carry classes such as `animate-in`, `fade-in-0` and `zoom-in-95`, but `tw-animate-css`, the package that defines them, is installed and never imported. Tailwind generates no rules for those classes, so every floating panel opens and closes at once, and the next `shadcn add` will assume the classes work. The maintainer decided on issue #217 that floating panels animate, and that the **popover** and the tooltip are the ones this change animates: the select lists keep Shadcn's `animate-none` (see Out of Scope).

## What Changes

- `src/styles/globals.css` imports `tw-animate-css` after `tailwindcss`, so the existing `animate-in` / `animate-out`, `fade-*`, `zoom-*` and `slide-in-from-*` classes in `src/ui/popover.tsx` and `src/ui/tooltip.tsx` produce their motion. `src/ui/select.tsx` carries the same classes, but `data-[align-trigger=true]:animate-none` switches them off for the item-aligned list both uses take, and stays.
- A **visitor** who asks the operating system for reduced motion (`prefers-reduced-motion: reduce`) sees the popover and the tooltip open and close without motion. One rule in `src/styles/globals.css` does this for the two components, so a component added later by `shadcn add` is covered once its slot is added.
- The design system standard records the rule: floating panels animate through `tw-animate-css`, and reduced motion switches the animation off.
- E2E tests prove the animation runs, and stops under reduced motion. Existing E2E steps that check a closed floating panel keep working because Playwright assertions auto-wait.

## Capabilities

### New Capabilities

- `app/overlay-motion`: how the **popover** and the tooltip animate when they open and close, and that they do not animate for a **visitor** who prefers reduced motion.

### Modified Capabilities

None. The `players/player-overview` requirements say where the **filters panel** appears, not how it moves.

## Impact

- **Code:** `src/styles/globals.css` only. The `src/ui/` components already carry the classes and stay unchanged.
- **Tests:** new E2E spec `tests/e2e/app/overlay-motion.spec.ts`; existing E2E specs are re-run, since a closing floating panel now stays in the DOM until its exit animation ends.
- **Docs:** `docs/standards/design-system-standard.md`.
- **Dependencies:** none added. `tw-animate-css` is already in `package.json`.
- **Unchanged:** the **sheet**, which uses transitions, not `tw-animate-css`.

## Out of Scope

- Animating other components, such as the **sheet**.
- Animating the select lists. Both uses (`src/modules/players/ui/list-filters/FilterField.tsx`, `src/app/layout/LanguageSelect.tsx`) take `SelectContent`'s default `alignItemWithTrigger`, which keeps `animate-none`. The maintainer chose to leave them and record a follow-up issue.
- Other Shadcn defaults this project has not wired up.
- Removing `tw-animate-css` (the "don't animate" option the issue offered and the maintainer declined).

## Traceability

- Issue: [#217, Wire up or remove tw-animate-css so the overlay animation classes take effect](https://github.com/jirikrucek/ricochet-app/issues/217)
- Decision: [maintainer's reply "Animate"](https://github.com/jirikrucek/ricochet-app/issues/217#issuecomment-7325042551)
- Decision: [maintainer's reply "A", popover and tooltip only](https://github.com/jirikrucek/ricochet-app/issues/217#issuecomment-7336467928)
