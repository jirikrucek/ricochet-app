# Design System Standard

This project uses a design system defined in DESIGN.md.

For all UI work:

- Use the color tokens exactly as specified in DESIGN.md. No custom hex values.
- Apply the type scale to all text elements
- Use the spacing scale for margins, padding, gaps, sizes, insets and widths. Use the named tokens (`p-base`, `gap-sm`, `size-base`, `top-md`), not numeric utilities (`p-4`, `gap-2`, `size-4`, `top-3`) or arbitrary values. [Numeric exceptions](#numeric-exceptions) lists what stays numeric.
- Use the one breakpoint DESIGN.md lists, `tablet` (744px). Don't use Tailwind's `sm:` to `2xl:` variants.
- Set no raw font weight (`font-medium`); a text style's weight comes from its `type-*` primitive.
- Do not introduce new design decisions without a reason

ESLint's `project/design-tokens` rule (`tools/eslint/designTokens.mjs`) enforces the bans above in the class names of `src/` string and template literals, tests excluded: a hex colour in an arbitrary value, a `sm:` to `2xl:` variant or its `max-` form, a named `font-*` weight (such as `font-medium`), `text-xs`, `text-sm`, a non-zero numeric or arbitrary length for a margin, padding or gap, one that equals a spacing token for a size, inset, width, height or translate, and [`bg-muted`](#where-things-live). The rest stays with review, Tailwind's default palette and whether a numeric value is listed under [Numeric exceptions](#numeric-exceptions) included.

## User-facing text

Reference user-facing copy in components by translation key with `t(...)` from `useTranslation`. The language selector uses the locale-invariant native names defined by [ADR 0006](../adr/ADR0006-language-selector-uses-native-labels-and-flags.md). ESLint checks literal copy in JSX children and text attributes. A unit test checks that every locale in `src/locales/` has the same keys as English. See [ADR 0005](../adr/ADR0005-adopt-frontend-localization-with-i18next.md).

## Vendored artwork

The "no custom hex values" rule governs UI styling. Vendored artwork rendered as an image keeps its intrinsic colours inside the asset file: the brand logo (`src/assets/brand/`), the favicon (`public/favicon.svg`) and the flag SVGs (`src/assets/flags/`). Don't map those fills to tokens, and don't reuse their hex values in component styles. See [ADR 0008](../adr/ADR0008-vendored-brand-artwork-keeps-its-own-colours.md).

## Where things live

- The DESIGN.md tokens, the typography primitives and the app-level base styles live in `src/styles/globals.css`, the only stylesheet (the project has one frontend surface).
- The rules above apply to the Shadcn primitives in `src/ui/` too: after `shadcn add` or an update, replace numeric spacing and `text-xs`/`text-sm` with the nearest token. Where no token matches a text size, margin, padding or gap (for example 6px or 10px), round up to the next token. A size, inset or width that no token matches stays numeric, as [Numeric exceptions](#numeric-exceptions) says.
- In this theme `muted` is a text colour (`--color-muted`, `#6a6a6a`), and no background `muted` exists, so `bg-muted` renders as that gray. After `shadcn add` or an update, replace `bg-muted` in `src/ui/` with `bg-accent`, the hover fill.

### Numeric exceptions

The named-token rule covers every spacing utility, those of margins, padding, gaps, sizes (`size-*`, `h-*`, `w-*`), insets (`top-*`, `right-*`, `inset-*`) and widths (`min-w-*`, `max-w-*`) among them, and transforms (`translate-*`). Where a token matches the value exactly, use it. These stay numeric, and a new one is added here:

1. **A value no token matches, for a size, inset or width**: the Shadcn control heights and icon sizes between two tokens (`h-7`, `h-9`, `h-10`, `size-3.5`, `size-7`, `size-9`) and the select popup's `min-w-36`. Rounding to the next token, as margins and padding do, would resize the control or merge two sizes of it.
2. **An overlay's animation distance**: the `translate-*` distance a sheet slides in from (`translate-y-[2.5rem]`) and the tw-animate-css `slide-in-from-*` distance.
3. **A tooltip arrow's geometry**: the size and offsets of the rotated square (`size-2.5`, `-left-1`, `top-1`, `-bottom-2.5`, `translate-y-[calc(-50%-2px)]`).
4. **A one-pixel nudge**: `translate-y-px`, the pressed button's shift.
5. **A zero, a fraction or a keyword**: `inset-0`, `top-0`, `w-3/4`, `top-1/2`, `-translate-y-1/2`, `h-full`, which no token replaces.
6. **A width or icon size of the app files that no token matches**: the navigation menu sheet's `max-w-80` (320px) and the language select's `w-40` (160px) in `src/app/layout/TopNav.tsx`, the players table's `w-24` (96px) nationality column and its `size-5` (20px) flag in `src/modules/players/ui/PlayerTable.tsx`. No spacing token is 96px, 160px or 320px, and 20px falls between `base` (16px) and `lg` (24px). Rounding to the next token would resize the layout or merge two icon sizes.

## Token naming convention

| DESIGN.md reference | CSS custom property |
| --- | --- |
| `{colors.primary}` | `var(--color-primary)` / `text-primary` / `bg-primary` |
| `{spacing.base}` | `var(--spacing-base)` / `px-base` / `gap-base` |
| `{rounded.sm}` | `var(--radius-sm)` / `rounded-sm` |
| `{typography.body-md}` | `var(--text-body-md)` / `text-body-md` / `type-body-md` |

A new `--text-*`, `--spacing-*` or `--container-*` token in `src/styles/globals.css` is also registered in `src/ui/cnConfig.ts`. Otherwise `cn` reads `text-body-sm` as a text colour and a later colour class removes it, and it doesn't merge two classes of a custom spacing group; a unit test fails when the two lists differ.

The width utilities `w-`, `min-w-`, `max-w-` and `basis-` named `xs` to `xl` keep Tailwind's container scale (`max-w-sm` is 24rem), as Shadcn expects, even though spacing tokens share those names; a unit test guards it. For a width of a spacing token, use `size-*` or `w-(--spacing-sm)`.

Prefer Tailwind classes backed by the theme tokens. Inline `style={{ ... }}` is only acceptable when a CSS property cannot be expressed cleanly with Tailwind utilities or the shared typography primitives.

## Typography primitives

Reusable `type-*` classes (for example `type-body-md`, `type-caption`) are defined in `src/styles/globals.css`. Use them instead of repeating font size, weight, line-height, and tracking in component files. Add a new primitive there when a text style repeats; don't define it in a component.

## Dark mode

Dark mode is **not currently supported**. Do not add `dark:*` classes or dark-theme token overrides until the product explicitly adopts a dark theme. ESLint's `no-restricted-syntax` rule rejects `dark:` class modifiers in TypeScript source strings.

## DESIGN.md

DESIGN.md is the source of the tokens, and `src/styles/globals.css` must match it; a unit test compares them. DESIGN.md must pass `npm run design:lint` (0 errors).
