## Context

`tw-animate-css` is a runtime dependency that `src/styles/globals.css` never imports (`@import 'tailwindcss';` is the last import, and `git log -S` shows the package was never imported). The Shadcn `base-nova` components `src/ui/popover.tsx`, `src/ui/select.tsx` and `src/ui/tooltip.tsx` carry its classes (`data-open:animate-in`, `fade-in-0`, `zoom-in-95`, the `slide-in-from-*` set, and the `animate-out` counterparts), so Tailwind emits no rule for them and the floating panels appear and vanish at once. The built CSS has no `animate-in`. Nothing else in the code uses the package: `PlayerTable.tsx` uses `animate-pulse`, which Tailwind provides itself, and the **sheet** uses transitions.

The maintainer decided that overlays do not animate ([issue #217](https://github.com/jirikrucek/ricochet-app/issues/217#issuecomment-7357769232)). Today's behaviour is therefore the wanted one; the change makes the code say so.

```mermaid
flowchart LR
  P[package.json] -.->|removed| T[tw-animate-css]
  C[src/ui popover, select, tooltip] -->|keeps position and colour classes| W[tailwindcss]
  C -.->|animation classes removed| T
  U[unit guard in designTokens.unit.test.ts] -->|reads| C
```

## Goals / Non-Goals

**Goals:**
- No class in `src/ui/` refers to a rule that nothing generates.
- The dead dependency is gone from `package.json` and `package-lock.json`.
- A `shadcn add` or update that brings the classes back fails a test.

**Non-Goals:**
- Animating any overlay, with `tw-animate-css` or otherwise.
- Changing the **sheet**, `animate-pulse` or any other Shadcn default.
- Changing the components' positioning, colours, durations or `data-*` selectors that do not drive an animation.

## Decisions

1. **Remove the package and the classes.** This is the maintainer's decision. Alternative: import the package, which the maintainer first chose and then reversed.
2. **Remove `data-[align-trigger=true]:animate-none` from the select list too.** It exists only to switch off the classes this change removes, so it would be dead after it.
3. **Keep `duration-100`.** It sets the transition duration, which no longer matters but belongs to Shadcn's default for these components; removing it widens the diff for nothing.
4. **Guard with a unit test in `src/styles/designTokens.unit.test.ts`**, next to the test that guards `bg-muted` in `src/ui/`, which has the same cause: a `shadcn add` re-introduces the class. It fails on `animate-in`, `animate-out`, `fade-in-*`, `fade-out-*`, `zoom-in-*`, `zoom-out-*` and `slide-in-from-*`.
5. **Prove the behaviour with computed styles, not pixels** (ADR 0009). E2E tests read each panel's `animation-name` through `getComputedStyle` and expect `none`. They pass before and after the change, since the visible behaviour does not change; the unit guard is the test that goes red first.

## Risks / Trade-offs

- [The E2E tests for "no animation" already pass today] -> The unit guard is written first and fails on today's classes; the E2E tests are checked once by temporarily importing `tw-animate-css`, which turns them red.
- [A future decision to animate has to redo the removal] -> The removal is one commit; the design system standard names the way back.

## Migration Plan

Ship as one change. Rollback is reverting it, which restores the classes and the dependency.

## Open Questions

None. No in-force ADR needs to be revisited.
