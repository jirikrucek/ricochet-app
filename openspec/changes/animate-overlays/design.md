## Context

`tw-animate-css` is a runtime dependency that `src/styles/globals.css` never imports (`@import 'tailwindcss';` is the last import). The Shadcn `base-nova` components `src/ui/popover.tsx`, `src/ui/select.tsx` and `src/ui/tooltip.tsx` carry its classes (`data-open:animate-in`, `fade-in-0`, `zoom-in-95`, the `slide-in-from-*` set, and the `animate-out` counterparts), so Tailwind emits no rule for them and the floating panels appear and vanish at once. The built CSS has no `animate-in`. Once the package is imported, the popover and the tooltip animate, but the select list does not: `SelectContent` defaults to `alignItemWithTrigger = true`, which sets `data-align-trigger="true"` and with it Shadcn's `data-[align-trigger=true]:animate-none`, deliberately, because an item-aligned list opens over its trigger. Both uses take the default. Running the app with the import added shows it: the popover and tooltip report `animation-name` `enter` / `exit`, the select list `none`.

The maintainer chose to animate ([issue #217](https://github.com/jirikrucek/ricochet-app/issues/217#issuecomment-7325042551)), and then chose option A: the **popover** and the tooltip only, the select lists left as they are ([reply](https://github.com/jirikrucek/ricochet-app/issues/217#issuecomment-7336467928)). `tw-animate-css` defines no `prefers-reduced-motion` handling of its own, so the import alone would animate for a **visitor** who asked for less motion.

Base UI (ADR 0015) marks a floating panel with `data-open` and `data-closed` and keeps a closing panel mounted until its CSS animations have finished, so an exit animation delays removal from the DOM.

```mermaid
flowchart LR
  G[globals.css] -->|imports| T[tw-animate-css]
  G -->|imports| W[tailwindcss]
  C[src/ui popover, tooltip] -->|class names| W
  T -->|defines animate-in, fade-*, zoom-*| W
  B[Base UI popup] -->|data-open / data-closed| C
  M[prefers-reduced-motion rule in globals.css] -->|animation: none| C
```

## Goals / Non-Goals

**Goals:**
- The animation classes already in the popover and the tooltip take effect.
- A device that asks for reduced motion gets no motion from them, now and for components a later `shadcn add` brings.

**Non-Goals:**
- Animating the **sheet** (it uses transitions) or any other component.
- Changing the components' classes, durations or easing.
- Animating the select lists, by passing `alignItemWithTrigger={false}` or otherwise. It would open the list below its trigger instead of over it, a visual change the maintainer declined for now; a follow-up issue records it.
- Wiring up other Shadcn defaults.

## Decisions

1. **Import the package in `globals.css`, right after `@import 'tailwindcss';`.** This is the Shadcn default for Tailwind 4 and needs no component change. Alternative: remove the package and the classes. Declined by the maintainer.
2. **Switch motion off with one rule in `globals.css`, not a `motion-reduce:` class on every component.** A rule inside `@media (prefers-reduced-motion: reduce)` that sets `animation: none` on the popup elements the two components render (`data-slot` `popover-content` and `tooltip-content`, which are the elements that carry `data-open` / `data-closed`). It is written outside any `@layer`, so it beats the `utilities` layer where `animate-in` lives. Base UI then sees no running animation and unmounts a closing panel at once. Alternative: `motion-reduce:animate-none` on each component's class list. It needs the same edit again after every `shadcn add` or update, which is the failure this issue is about, and it depends on utility ordering.
3. **No global `* { animation: none }` reset.** It would also stop `animate-pulse` on the loading skeleton, which is a separate decision.
4. **Prove it with computed styles, not pixels** (ADR 0009). E2E tests read the popup's `animation-name` through `getComputedStyle` while it opens or closes, and with `page.emulateMedia({ reducedMotion: 'reduce' })` expect `none`.

## Risks / Trade-offs

- [A closing panel stays in the DOM for the exit animation (100ms on the popover), so an E2E step that checks a closed panel could race it] -> Playwright assertions auto-wait; the full E2E suite runs in the slice that adds the import, and any step that reads the DOM once gets an auto-waiting assertion.
- [The `data-slot` selectors miss a new floating component] -> The design system standard states the rule, so a new component adds its slot to the rule.
- [Tooltip `data-[state=delayed-open]` is a Radix attribute that Base UI never sets, so the delayed-open classes are inert] -> They are harmless, and the open and closed classes drive the motion. Cleaning them is out of scope.

## Migration Plan

Ship as one change. Rollback is removing the import line (and the rule), which restores today's behaviour.

## Open Questions

None. No in-force ADR needs to be revisited.
