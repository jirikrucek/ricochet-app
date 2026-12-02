## Context

`src/ui/cn.ts` re-exports `cn` from the `cn` package (0.5.2), a compiled drop-in for `clsx` + `tailwind-merge`. Its default configuration knows Tailwind's built-in theme only. `src/styles/globals.css` adds custom names in `@theme`: font sizes (`--text-body-sm`, `--text-title-sm`, ...), spacing and sizes (`--spacing-base`, `--spacing-section`, `--spacing-control-lg`, ...) and container widths (`--container-app-shell`, `--container-form-field`). The default `text-*` colour group accepts any name, so `text-body-sm` is a colour and `text-popover-foreground` replaces it. The `px-*`, `h-*` and `size-*` groups accept only Tailwind's numeric scale, so `px-md` and `px-base` are two unrelated classes. Observed with the installed package: `cn('text-body-sm text-popover-foreground')` returns `text-popover-foreground`, `cn('px-md px-base')` returns `px-md px-base`. Radius names (`xs` to `xl`) are t-shirt sizes, which the default configuration already knows.

`src/ui/button.tsx` puts `text-body-sm` in its base classes and `text-primary-foreground` in the default variant, which is why the Apply button loses its size. `popover.tsx`, `tooltip.tsx`, `sheet.tsx` and `select.tsx` have the same order, so a **popover** and a **sheet** lose their sizes too.

## Goals / Non-Goals

**Goals:**
- A font-size class and a colour class never remove each other, for every `--text-*` name.
- Two classes of one spacing, size or container group merge, the later one winning, for every custom name.
- A new token in `globals.css` that `cn` doesn't know fails a test.

**Non-Goals:**
- Changing any component's classes or the tokens.
- Generating the `cn` configuration from the stylesheet at build time.

## Decisions

- **Configure `cn` with `createCn` from `cn/config`, extending the default theme.** The `theme` keys `text` (font sizes), `spacing` and `container` take the custom names, and the package's own groups then use them, so no custom class group or conflict rule is needed. Alternative: add `classGroups` and `conflictingClassGroups` by hand. Rejected, because it repeats the knowledge the built-in groups already have and can drift from them.
- **List the names in `src/ui/cn.ts`, and guard the list with a unit test.** `cn` runs in the browser, which cannot read `globals.css`. A test in `src/ui/` reads the stylesheet and fails on any `--text-*`, `--spacing-*` or `--container-*` name the configuration lacks, and on any name it lists that the stylesheet lacks. Alternative: import the names from a generated module. Rejected as a build step for about 30 names.
- **Keep the export `cn` from `./cn`.** Every import stays unchanged.
- **Test the behaviour with a unit test and one E2E scenario.** The unit test pins the merge results of the issue. Only a computed `font-size` in the running app sees the user-visible effect, so an E2E scenario on the Apply button covers the spec (ADR 0009: computed styles, not pixels).

## Risks / Trade-offs

- [A new token is added to `globals.css` and not to `cn.ts`] -> the drift test fails.
- [A name in `--spacing-*` such as `sm` also matches width classes (`w-sm`)] -> the width groups already take spacing, and the design system standard keeps `max-w-sm` on the container scale through `--max-width-*`, which the existing unit test guards.
- [A previously hidden class order now changes rendering] -> only components that relied on the dropped class change, and they get the size their classes already ask for; a visual check on `/players` covers the Apply button.

## Migration Plan

None. A code change ships with the next deploy and reverts with it.

## Open Questions

None. No in-force ADR needs revisiting.
