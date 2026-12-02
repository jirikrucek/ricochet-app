# Design System Standard

This project uses a design system defined in DESIGN.md.

For all UI work:
- Use the color tokens exactly as specified in DESIGN.md. No custom hex values.
- Apply the type scale to all text elements
- Use the spacing scale for margins, padding, and gaps. Use the named tokens (`p-base`, `gap-sm`), not numeric utilities (`p-4`, `gap-2`) or arbitrary values.
- Do not introduce new design decisions without a reason

## Vendored artwork

The "no custom hex values" rule governs UI styling. Vendored artwork rendered as an image keeps its intrinsic colours inside the asset file: the brand logo (`src/assets/brand/`), the favicon (`public/favicon.svg`) and the flag SVGs (`src/assets/flags/`). Don't map those fills to tokens, and don't reuse their hex values in component styles. See [ADR 0008](../adr/ADR0008-vendored-brand-artwork-keeps-its-own-colours.md).

## Where things live

- The DESIGN.md tokens, the typography primitives and the app-level base styles live in `src/styles/globals.css`, the only stylesheet (the project has one frontend surface).
- The rules above apply to the Shadcn primitives in `src/ui/` too: after `shadcn add` or an update, replace numeric spacing and `text-xs`/`text-sm` with the nearest token. Where no token matches a size (for example 6px or 10px), round up to the next token.
- In this theme `muted` is a text colour (`--color-muted`, `#6a6a6a`), and no background `muted` exists, so `bg-muted` renders as that gray. After `shadcn add` or an update, replace `bg-muted` in `src/ui/` with `bg-accent`, the hover fill; a unit test fails on `bg-muted` there.

## Token naming convention

| DESIGN.md reference | CSS custom property |
|---|---|
| `{colors.primary}` | `var(--color-primary)` / `text-primary` / `bg-primary` |
| `{spacing.base}` | `var(--spacing-base)` / `px-base` / `gap-base` |
| `{rounded.sm}` | `var(--radius-sm)` / `rounded-sm` |
| `{typography.body-md}` | `var(--text-body-md)` / `text-body-md` / `type-body-md` |

The width utilities `w-`, `min-w-`, `max-w-` and `basis-` named `xs` to `xl` keep Tailwind's container scale (`max-w-sm` is 24rem), as Shadcn expects, even though spacing tokens share those names; a unit test guards it. For a width of a spacing token, use `size-*` or `w-(--spacing-sm)`.

Prefer Tailwind classes backed by the theme tokens. Inline `style={{ ... }}` is only acceptable when a CSS property cannot be expressed cleanly with Tailwind utilities or the shared typography primitives.

## Typography primitives

Reusable `type-*` classes (for example `type-body-md`, `type-caption`) are defined in `src/styles/globals.css`. Use them instead of repeating font size, weight, line-height, and tracking in component files. Add a new primitive there when a text style repeats; don't define it in a component.

## Motion

Floating Shadcn components animate through `tw-animate-css`, which `src/styles/globals.css` imports after `tailwindcss`: the popover and the tooltip open and close with a fade and zoom. The select lists keep Shadcn's `animate-none` for an item-aligned list, which opens over its trigger. A device that asks for `prefers-reduced-motion: reduce` gets no motion from them: one unlayered rule at the end of `src/styles/globals.css` sets `animation: none` on each floating component's `data-slot`, so a new floating component adds its slot there instead of a `motion-reduce:` class in its own file. Don't add a global `animation: none` reset, which would also stop `animate-pulse` on the loading skeleton. Tests read the computed `animation-name`, not pixels ([ADR 0009](../adr/ADR0009-e2e-tests-do-not-use-pixel-snapshots.md)).

## Dark mode

Dark mode is **not currently supported**. Do not add `dark:*` classes or dark-theme token overrides until the product explicitly adopts a dark theme.

## DESIGN.md

DESIGN.md is the source of the tokens, and `src/styles/globals.css` must match it; a unit test compares them. DESIGN.md must pass `npm run design:lint` (0 errors).