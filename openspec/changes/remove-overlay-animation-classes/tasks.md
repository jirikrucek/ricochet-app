## 1. Slice: floating panels carry no animation classes

- [x] 1.1 Write a failing unit test in `src/styles/designTokens.unit.test.ts`, in a `describe` next to the `bg-muted` one, that fails on any `animate-in`, `animate-out`, `fade-in-*`, `fade-out-*`, `zoom-in-*`, `zoom-out-*` or `slide-in-from-*` class in a file of `src/ui/`. Confirm it fails on `popover.tsx`, `select.tsx` and `tooltip.tsx`.
- [x] 1.2 Write E2E tests in `tests/e2e/app/overlay-motion.spec.ts`, in a `test.describe` titled "Floating panels open and close without animation", for the three scenarios of that requirement: the filters popover, the HU flag tooltip and the language select list each report a computed `animation-name` of `none` once open. Assert computed styles, not pixels (ADR 0009). They pass on today's build, since the classes generate no rules.
- [x] 1.3 Remove the `animate-*`, `fade-*`, `zoom-*` and `slide-in-from-*` classes from `src/ui/popover.tsx`, `src/ui/select.tsx` and `src/ui/tooltip.tsx`, `data-[align-trigger=true]:animate-none`, the `data-align-trigger` attribute and `duration-100` included, and make 1.1 pass. Run `grep -rnE "animate-(in|out)|zoom-(in|out)|slide-in-from" src/ui` and confirm it prints nothing.
- [x] 1.4 Uninstall the dependency with `npm uninstall tw-animate-css`, and confirm it is gone from `package.json` and `package-lock.json`.
- [x] 1.5 Check that 1.2 has teeth: add `@import 'tw-animate-css';` to `src/styles/globals.css` temporarily with the classes restored from `git stash`, see the E2E tests fail, then revert both. Run `npm run build` and confirm `grep -c animate-in dist/assets/*.css` prints `0`.
- [x] 1.6 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings.

## 2. Slice: record the rule

- [x] 2.1 Add a "Motion" section to `docs/standards/design-system-standard.md`: floating Shadcn components appear and disappear at once, `tw-animate-css` is not installed, and after `shadcn add` or an update the animation classes are removed from `src/ui/` (a unit test fails on them). Run `npm run docs:check`.
- [x] 2.2 Run `openspec validate remove-overlay-animation-classes --type change --strict` and `npm run spec:validate`.
- [x] 2.3 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings.
