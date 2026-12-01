## 1. Hovered controls keep their text readable

One slice, end to end: the tests come first and fail on the current `bg-muted`, then the class change makes them pass.

- [x] 1.1 Write the E2E test "Hovered page link keeps readable text" in `tests/e2e/players/pagination.spec.ts`, inside a `test.describe('Hovered controls keep their text readable')`: hover Next, assert its computed `background-color` equals `--color-surface-strong` and that the text contrast is at least 4.5:1; see it fail
- [x] 1.2 Write the E2E test "Hovered Retry button keeps readable text" in `tests/e2e/players/states.spec.ts` in a describe of the same name, with the same assertions on the Retry button of the error state; see it fail
- [x] 1.3 Write the unit test in `src/styles/designTokens.unit.test.ts` that fails on `bg-muted` in any file under `src/ui/`; see it fail
- [x] 1.4 In `src/ui/button.tsx`, replace `hover:bg-muted` and `aria-expanded:bg-muted` with `hover:bg-accent` and `aria-expanded:bg-accent` in `outline` and `ghost`, and replace the `secondary` hover's `color-mix` with `hover:bg-accent`; the three new tests pass
- [x] 1.5 Add the line to the Shadcn rules of `docs/standards/design-system-standard.md`: in this theme `muted` is a text colour, so hover fills use `accent`
- [x] 1.6 Run `/code-health` on this slice alone, with `HEAD` as the fixed point before the slice is committed, and fix its critical findings
- [x] 1.7 Run `openspec validate fix-hover-contrast-of-ghost-and-outline-buttons --type change --strict`
