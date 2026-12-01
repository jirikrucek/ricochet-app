## 1. Slice: floating panels animate when they open and close

- [ ] 1.1 Write failing E2E tests in `tests/e2e/app/overlay-motion.spec.ts`, in a `test.describe` titled "Floating panels animate when they open and close", for the four scenarios of that requirement: the filters popover, the nationality select list and the HU flag tooltip each report a computed `animation-name` other than `none` right after opening, and the popover reports one while closing with Escape and then leaves the DOM. Assert computed styles, not pixels (ADR 0009). Confirm they fail on today's build.
- [ ] 1.2 Add `@import 'tw-animate-css';` after `@import 'tailwindcss';` in `src/styles/globals.css`, and make 1.1 pass. Run `npm run build` and confirm `grep -c animate-in dist/assets/*.css` is at least 1.
- [ ] 1.3 Run the whole E2E suite (`npm run test:e2e`) and give any step that checks a closed floating panel once, without auto-waiting, an auto-waiting assertion, since a closing panel now stays mounted until its exit animation ends.
- [ ] 1.4 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings.

## 2. Slice: reduced motion switches the animation off

- [ ] 2.1 Write failing E2E tests in the same spec, in a `test.describe` titled "Floating panels do not animate for a visitor who prefers reduced motion", using `page.emulateMedia({ reducedMotion: 'reduce' })`, for the two scenarios of that requirement: the popover, the select list and the tooltip report a computed `animation-name` of `none`. Confirm they fail after slice 1.
- [ ] 2.2 Add one unlayered `@media (prefers-reduced-motion: reduce)` rule to `src/styles/globals.css` that sets `animation: none` on `[data-slot='popover-content']`, `[data-slot='select-content']` and `[data-slot='tooltip-content']`, with a comment saying why it sits outside any layer. Make 2.1 pass.
- [ ] 2.3 Re-run the slice 1 tests under the default media setting to check they still pass, and run `npm run design:lint` and `npm run lint`.
- [ ] 2.4 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings.

## 3. Slice: record the rule

- [ ] 3.1 Add a "Motion" section to `docs/standards/design-system-standard.md`: floating Shadcn components animate through `tw-animate-css`, imported in `src/styles/globals.css`, and a new floating component adds its `data-slot` to the reduced-motion rule. Run `npm run docs:check`.
- [ ] 3.2 Run `openspec validate animate-overlays --type change --strict` and `npm run spec:validate`.
- [ ] 3.3 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings.
