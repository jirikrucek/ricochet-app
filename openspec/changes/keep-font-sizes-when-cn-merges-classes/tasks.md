## 1. Merged classes keep the type scale

One slice, end to end: the tests come first and fail on the current plain `cn`, then the configuration makes them pass.

- [x] 1.1 Write `src/ui/cn.unit.test.ts` with the issue's strings: `cn('text-body-sm text-popover-foreground')` keeps both classes, `cn('text-title-sm font-medium text-foreground')` keeps all three, `cn('px-md px-base')` returns `px-base`, `cn('h-9 h-control-lg')` returns `h-control-lg`; see it fail
- [x] 1.2 Write the E2E test "Apply button is shown at the body-sm size" in `tests/e2e/players/filters-panel.spec.ts`, inside a `test.describe('Filters panel keeps the type scale of the design system')`: open the filters panel, assert the Apply button's computed `font-size` is `14px` and its class list contains `text-body-sm`; see it fail
- [x] 1.3 In `src/ui/cn.ts`, build `cn` with `createCn` from `cn/config`, registering the `--text-*` names under the theme key `text`, and the custom spacing and container names under `spacing` and `container`; the tests from 1.1 and 1.2 pass
- [ ] 1.4 Run `/code-health` on this slice alone, with `HEAD` as the fixed point before the slice is committed, and fix its critical findings

## 2. A new token cannot bring the bug back

One slice: the drift guard first, then the rule that tells the next author about it.

- [x] 2.1 Write the unit test in `src/ui/cn.unit.test.ts` that reads `src/styles/globals.css` and fails when a `--text-*`, `--spacing-*` or `--container-*` name is missing from the `cn` configuration, or when the configuration lists a name the stylesheet lacks; see it fail against a temporarily removed name, then pass
- [x] 2.2 Add the rule to `docs/standards/design-system-standard.md`: a new `--text-*`, `--spacing-*` or `--container-*` token is also registered in `src/ui/cn.ts`, and a unit test guards it
- [ ] 2.3 Run `/code-health` on this slice alone, with `HEAD` as the fixed point before the slice is committed, and fix its critical findings
- [ ] 2.4 Run `openspec validate keep-font-sizes-when-cn-merges-classes --type change --strict`
