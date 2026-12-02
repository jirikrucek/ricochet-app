## Why

A **visitor** who opens the **filters panel** on the **player overview** sees the Apply button in the font size of its parent instead of the 14px of the type scale, and the tooltips, popovers and sheets lose their sizes the same way. The class merger `cn` doesn't know the design system's custom theme tokens, so it reads a font-size class such as `text-body-sm` as a text colour and a later colour class removes it. Custom spacing classes such as `px-md` and `px-base` don't merge either, so an override doesn't replace a default and CSS source order decides. No test catches it, because nothing asserts a computed font size.

## What Changes

- `cn` in `src/ui/cn.ts` is configured with the design system's theme: the `--text-*` names are font sizes, and the custom spacing and container names sit in their groups, so classes conflict only within their own group.
- `cn('text-body-sm text-popover-foreground')` keeps both classes, `cn('px-md px-base')` returns `px-base`, and `cn('h-9 h-control-lg')` returns `h-control-lg`.
- A unit test for `cn` checks those strings, and a second test fails when a `--text-*`, `--spacing-*` or `--container-*` name in `src/styles/globals.css` is missing from the `cn` configuration, so a new token cannot silently reintroduce the bug.
- The Apply button in the **filters panel** is shown at 14px, checked by a new E2E scenario.
- `docs/standards/design-system-standard.md` says that a new theme token is also registered in `src/ui/cn.ts`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `players/player-overview`: a new requirement says that the filters panel keeps the type scale of the design system, so its Apply button is shown at 14px.

## Impact

- **Code:** `src/ui/cn.ts`, used by every component in `src/ui/` and by the modules' components that call `cn`.
- **Tests:** a new `src/ui/cn.unit.test.ts` and a new E2E scenario in `tests/e2e/players/filters-panel.spec.ts`.
- **Docs:** the `player-overview` spec and `docs/standards/design-system-standard.md`.
- **Unchanged:** the design tokens, `DESIGN.md`, the component class lists, the URL, the backend and the dependencies (`cn/config` ships with the installed `cn` package).

## Out of Scope

- Restyling any component. Elements only get back the sizes their classes already ask for.
- Replacing the `cn` package.
- A lint rule or a code generator that derives the `cn` configuration from `globals.css`.

## Traceability

- Issue: [#209, Keep the design system's font sizes when cn merges classes](https://github.com/jirikrucek/ricochet-app/issues/209)
- Grilling: not run, because the session is unattended and the issue states the decisions.
