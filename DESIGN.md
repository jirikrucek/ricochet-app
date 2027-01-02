---
version: alpha
name: Ricochet App Design System
description: A warm, generous app anchored on a clean white canvas and the brand primary (#ff385c), the single color voltage; its AA-contrast variant (#c9003b) fills every primary CTA and the brand itself colors the inline links. Inter display headings use weights 500, 600, and 700 at 20–28px. Generous whitespace supports the type hierarchy. Two sections (Players, Tournaments) sit in the top nav. Softly rounded controls (`{rounded.lg}` 20px default buttons and surfaces, `{rounded.md}` 14px surfaces, `{rounded.full}` pills) read as friendly and human.

colors:
  primary: '#ff385c'
  primary-active: '#e00b41'
  primary-aa: '#c9003b'
  primary-disabled: '#ffd1da'
  primary-error-text: '#c13515'
  primary-error-text-hover: '#b32505'
  luxe: '#460479'
  plus: '#92174d'
  ink: '#222222'
  body: '#3f3f3f'
  muted: '#6a6a6a'
  muted-soft: '#929292'
  hairline: '#dddddd'
  hairline-soft: '#ebebeb'
  border-strong: '#c1c1c1'
  canvas: '#ffffff'
  surface-soft: '#f7f7f7'
  surface-card: '#ffffff'
  surface-strong: '#f2f2f2'
  on-primary: '#ffffff'
  on-dark: '#ffffff'
  legal-link: '#428bff'
  star-rating: '#222222'
  scrim: '#000000'

typography:
  display-xl:
    fontFamily: "'Inter', system-ui, -apple-system, Roboto, 'Helvetica Neue', sans-serif"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.43
    letterSpacing: 0px
  display-lg:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 1.18
    letterSpacing: -0.44px
  display-md:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.43
    letterSpacing: 0px
  display-sm:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.20
    letterSpacing: -0.18px
  title-md:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0px
  title-sm:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0px
  rating-display:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -1px
  body-md:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0px
  body-sm:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: 0px
  caption:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.29
    letterSpacing: 0px
  caption-sm:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.23
    letterSpacing: 0px
  badge:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.18
    letterSpacing: 0px
  micro-label:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: 0px
  uppercase-tag:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 8px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: 0.32px
  button-md:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0px
  button-sm:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.29
    letterSpacing: 0px
  link:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: 0px
  nav-link:
    fontFamily: "'Inter', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0px

rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 14px
  lg: 20px
  xl: 32px
  full: 9999px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 64px
  control-lg: 56px
  nav-height: 80px
  form-field: 240px

components:
  button-primary:
    backgroundColor: '{colors.primary-aa}'
    textColor: '{colors.on-primary}'
    typography: '{typography.button-sm}'
    rounded: '{rounded.lg}'
    padding: 0 12px
    height: 32px
  button-primary-lg:
    backgroundColor: '{colors.primary-aa}'
    textColor: '{colors.on-primary}'
    typography: '{typography.button-md}'
    rounded: '{rounded.lg}'
    padding: 0 12px
    height: 36px
  button-secondary:
    backgroundColor: '{colors.surface-soft}'
    textColor: '{colors.ink}'
    typography: '{typography.button-sm}'
    rounded: '{rounded.lg}'
    padding: 0 12px
    height: 32px
  button-outline:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.ink}'
    typography: '{typography.button-sm}'
    rounded: '{rounded.lg}'
    padding: 0 12px
    height: 32px
  top-nav:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.ink}'
    typography: '{typography.nav-link}'
    height: 80px
  nav-link-active:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.ink}'
    typography: '{typography.nav-link}'
    rounded: '{rounded.none}'
  nav-link-inactive:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.muted}'
    typography: '{typography.nav-link}'
  language-select:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.ink}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.sm}'
---

## Overview

The Ricochet App design system is a clean, human-scaled interface built on a white canvas. The base is **pure white** (`{colors.canvas}` — #ffffff) with deep near-black ink (`{colors.ink}` — #222222) for headlines and body, and a single voltage of **Crimson** (`{colors.primary}` — #ff385c) carrying the inline brand link and, as its AA-contrast variant `{colors.primary-aa}` (#c9003b), every primary CTA. There is no secondary brand color in mainline views — the **Luxe purple** (`{colors.luxe}` — #460479) and **Plus magenta** (`{colors.plus}` — #92174d) tokens are reserved sub-brand accents that no screen uses today.

Type runs **Inter**, a variable font self-hosted through `@fontsource-variable/inter` and imported in `src/styles/globals.css`, with a system stack underneath. The display scale includes the 700-weight page and section headings shown in the type-scale table. Generous whitespace supports these headings.

The shape language is **soft**. The default and large buttons are 20px radius (`{rounded.lg}`), larger surfaces are 14px (`{rounded.md}`) or 20px (`{rounded.lg}`), and pills and circles are fully rounded (`{rounded.full}`). There is essentially no hard corner anywhere except the body grid itself — every interactive element is rounded.

**Key Characteristics:**

- Single accent color: `{colors.primary}` (#ff385c — "Crimson") carries the inline brand link, and `{colors.primary-aa}` (#c9003b, the AA-contrast Crimson) fills every primary CTA. Used scarcely — most pages are 90% white + ink with one or two Crimson moments.
- Custom variable type: `Inter`. Display weights sit at 500–700, body at 400. Modest weight is intentional — the system trusts content for visual heft.
- Two-section top nav: Players, Tournaments — each link uses an underline rule on the active state (`{component.nav-link-active}`). Below 744px the links and the language picker move into a menu sheet.
- The language picker is a select in the top nav (`{component.language-select}`).
- The footer is a single row over the white canvas, below a hairline: the muted legal line and an underlined ink link to the cookie policy — no card surface, no shadow.
- Overlays (the menu sheet, select and popover menus, the message below the nav bar's language selector) are the only elevated surfaces; everything else is flat.
- 8px base spacing system, with major sections at `{spacing.section}` (64px).

## Colors

### Brand & Accent

- **Crimson** (`{colors.primary}` — #ff385c): The single brand color. Used for inline brand links; its white text contrast is below AA, so it doesn't fill a CTA.
- **Crimson AA** (`{colors.primary-aa}` — #c9003b): The AA-contrast Crimson. Fills primary CTA backgrounds and the preview badge, with `{colors.on-primary}` text.
- **Crimson Active** (`{colors.primary-active}` — #e00b41): Reserved: a slightly more saturated press variant. No screen uses it today.
- **Crimson Disabled** (`{colors.primary-disabled}` — #ffd1da): Reserved: a pale tint for disabled CTAs. No screen uses it today.
- **Luxe Purple** (`{colors.luxe}` — #460479): Reserved sub-brand accent. No screen uses it today; it never appears in mainline views.
- **Plus Magenta** (`{colors.plus}` — #92174d): Reserved sub-brand accent, scoped like Luxe.

### Surface

- **Canvas** (`{colors.canvas}` — #ffffff): The default page floor for every public page. The app does not currently have a dark mode.
- **Surface Soft** (`{colors.surface-soft}` — #f7f7f7): The lightest fill — used on hover backgrounds and as the resting fill of the applied-filter chips and the table footer.
- **Surface Strong** (`{colors.surface-strong}` — #f2f2f2): Slightly heavier fill — the hover surface of the top nav's icon buttons.

### Hairlines & Borders

- **Hairline** (`{colors.hairline}` — #dddddd): The default 1px border tone — the top nav's bottom border and the footer's top border.
- **Hairline Soft** (`{colors.hairline-soft}` — #ebebeb): Reserved: a lighter divider for long-scrolling body separators. No screen uses it today.
- **Border Strong** (`{colors.border-strong}` — #c1c1c1): Reserved: a heavier stroke for form input outlines after focus. No screen uses it today.

### Text

- **Ink** (`{colors.ink}` — #222222): The dominant text color on light surfaces. Display headlines, body paragraphs, primary nav links, and most inline link text. Never pure black.
- **Body** (`{colors.body}` — #3f3f3f): Reserved: a secondary running-text color for long-form copy where ink would feel too heavy. No screen uses it today.
- **Muted** (`{colors.muted}` — #6a6a6a): Inactive nav-link labels, field labels, the pagination summary and the footer legal line.
- **Muted Soft** (`{colors.muted-soft}` — #929292): Disabled link text. Used very sparingly.
- **Star Rating** (`{colors.star-rating}` — #222222): Reserved for a future rating. It is the same ink token, so a rating would show in ink rather than yellow/gold. No screen uses it today.
- **On Primary** (`{colors.on-primary}` — #ffffff): White text on Crimson AA CTAs.

### Semantic

- **Error** (`{colors.primary-error-text}` — #c13515): Inline error text for form validation. Distinct from Crimson — slightly darker, more saturated red.
- **Error Hover** (`{colors.primary-error-text-hover}` — #b32505): Darkens on link hover.
- **Legal Link Blue** (`{colors.legal-link}` — #428bff): Inline links inside legal copy. No screen has one today.

### Scrim

- **Scrim** (`{colors.scrim}` — #000000 at 50% opacity): The modal backdrop tone, such as behind the menu sheet. Stored as the base hex; opacity is applied at render time.

## Typography

### Font Family

The system runs **Inter** for everything — display, body, navigation, captions, microcopy. Fallbacks walk `-apple-system, system-ui, Roboto, "Helvetica Neue", sans-serif`.

There is no separate display family. The variable font carries the entire scale.

### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use |
| --- | --- | --- | --- | --- | --- |
| `{typography.rating-display}` | 64px | 700 | 1.1 | -1px | Reserved; no screen uses it today |
| `{typography.display-xl}` | 28px | 700 | 1.43 | 0 | Page h1 |
| `{typography.display-lg}` | 22px | 500 | 1.18 | -0.44px | Reserved; no screen uses it today |
| `{typography.display-md}` | 21px | 700 | 1.43 | 0 | Reserved; no screen uses it today |
| `{typography.display-sm}` | 20px | 600 | 1.20 | -0.18px | Sub-section titles, the menu sheet title |
| `{typography.title-md}` | 16px | 600 | 1.25 | 0 | Reserved; no screen uses it today |
| `{typography.title-sm}` | 16px | 500 | 1.25 | 0 | Group heads |
| `{typography.body-md}` | 16px | 400 | 1.5 | 0 | Default running text |
| `{typography.body-sm}` | 14px | 400 | 1.43 | 0 | Meta lines, dates, secondary text |
| `{typography.caption}` | 14px | 500 | 1.29 | 0 | Field labels |
| `{typography.caption-sm}` | 13px | 400 | 1.23 | 0 | Footer legal line ("© 2026 Ricochet App") |
| `{typography.badge}` | 11px | 600 | 1.18 | 0 | Badge text |
| `{typography.micro-label}` | 12px | 700 | 1.33 | 0 | Micro-labels |
| `{typography.uppercase-tag}` | 8px | 700 | 1.25 | 0.32px (uppercase) | Reserved; no screen uses it today |
| `{typography.button-md}` | 16px | 500 | 1.25 | 0 | Large button labels |
| `{typography.button-sm}` | 14px | 500 | 1.29 | 0 | Default button labels |
| `{typography.link}` | 14px | 400 | 1.43 | 0 | Reserved; no screen uses it today |
| `{typography.nav-link}` | 16px | 600 | 1.25 | 0 | Top-nav labels (Players, Tournaments) |

### Principles

Display weights stay modest. The page h1 at 28px / 700 is deliberately small, so content carries the visual hierarchy.

`{typography.rating-display}` (64px / 700) is a reserved token for a large rating number; no screen uses it today.

### Note on Font Substitutes

Inter is used at its default metrics across the full type scale — no line-height or letter-spacing adjustments are needed beyond the values declared per token.

## Layout

### Spacing System

- **Base unit:** 4px (with 2px micro-step).
- **Tokens:** `{spacing.xxs}` 2px · `{spacing.xs}` 4px · `{spacing.sm}` 8px · `{spacing.md}` 12px · `{spacing.base}` 16px · `{spacing.lg}` 24px · `{spacing.xl}` 32px · `{spacing.xxl}` 48px · `{spacing.section}` 64px.
- **Layout tokens:** `{spacing.control-lg}` 56px, the height of the large form control (the apply-filters button, the filters trigger and the large select); `{spacing.nav-height}` 80px, the top nav's height and the scroll margin that keeps a scrolled-to table clear of it; `{spacing.form-field}` 240px, the width of a filter field (`--container-form-field`).
- **Section padding (vertical):** `{spacing.section}` (64px) for major page bands.
- **Gutters:** `{spacing.base}` (16px) between filter fields; `{spacing.lg}` (24px) between the links of the mobile menu.

### Grid & Container

- **Max content width:** 1280px centered (`--container-app-shell`), the width of the top nav, the page content and the footer.
- **Top nav:** a 3-column grid at tablet width and above (logo, nav links centered, language picker right); below 744px, the logo and a menu button.
- **Footer:** the legal line and the cookie policy link in the same 1280px container, wrapping when they don't fit on one row.

### Whitespace Philosophy

The system gives page bands 64px of vertical breathing room and keeps lists compact. The contrast is intentional: open bands around dense data tables.

## Elevation

The system is essentially **flat**. Body, header and footer carry no shadow; the top nav and footer are separated from the page by 1px hairlines. Overlays carry a shadow through Shadcn's shadow utilities: the select and popover menus and the message below the nav bar's language selector a medium one (`shadow-md`, with a 1px ink ring at 10% opacity), the menu sheet a larger one (`shadow-lg`) over the **modal scrim** (`{colors.scrim}` at 50% opacity).

There are no progressive elevation tiers beyond these two. Depth comes from the white-on-white surface separation and rounded-corner clipping rather than from layered shadows.

## Components

### Buttons

**`button-primary`** — The default button. `{colors.primary-aa}` fill (the AA-contrast Crimson), white text in `{typography.button-sm}`, 20px radius (`{rounded.lg}`), 12px horizontal padding, 32px height. On hover the fill drops to 80% opacity.

**`button-primary-lg`** — The large size of `button-primary`: `{typography.button-md}` text and 36px height. The apply-filters button on the players list stretches it to 56px with 24px horizontal padding.

**`button-secondary`** — `{colors.surface-soft}` fill, ink text, same shape and size as `button-primary`. On hover the fill becomes `{colors.surface-strong}`.

**`button-outline`** — Canvas fill, ink text, 1px `{colors.hairline}` border, same shape and size as `button-primary`. Used for the retry button of an error message. On hover the fill becomes `{colors.surface-strong}`.

**All buttons** — A disabled button drops to 50% opacity and ignores pointer events. A pressed button moves 1px down, with no color change. The `ghost`, `destructive` and `link` variants and the smaller and icon-only sizes are not described here.

### Top Navigation

**`top-nav`** — White surface, 80px height, 1px bottom hairline. The app logo sits flush left, the nav links (Players / Tournaments) sit in the center, and the language picker sits flush right. Below 744px the links and the picker move into a menu sheet behind a menu button.

**`nav-link-active`** — Ink label in `{typography.nav-link}` with a 2px ink underline rule.

**`nav-link-inactive`** — Muted label, no underline (a transparent 2px rule keeps the height stable). Becomes active on navigation.

### Language Picker

**`language-select`** — A select that shows the current language as its flag and native name, and lists every supported language the same way. White surface, ink text, `{rounded.sm}` 8px radius. In the top nav it sits at the small size with `{typography.body-sm}` text, in the menu sheet at the large size with `{typography.body-md}` text and a visible `{typography.caption}` muted label above it.

## Responsive Behavior

| Name | Width | Key Changes |
| --- | --- | --- |
| Mobile | < 744px | Top nav collapses to logo + menu button; the nav links and the language picker move into a sheet. |
| Tablet and up | ≥ 744px | Full top nav with the two nav links centered and the language picker on the right. |

Content width caps at 1280px on every page; the gutters absorb the rest.

### Touch Targets

- A button is 32px high by default and 36px at the large size, except the apply-filters button, which `button-primary-lg` stretches to 56px.
- The menu and close buttons in the top nav are 48×48px circles.

### Collapsing Strategy

- The nav links and the language picker collapse into a menu sheet below 744px.

## Known Gaps

- **Hover state colors:** documented for the buttons only; the hover of other controls, such as the nav links, is not specified.
- **Loading states / skeleton screens:** not specified.
- **Form input error states:** error text color (`{colors.primary-error-text}`) is documented, but the full input outline + helper-text combination on validation failure is not specified.
- **Sub-brand palettes:** Luxe (`{colors.luxe}`) and Plus (`{colors.plus}`) are documented as tokens, but their full sub-system (typography overrides, surface treatment) is not specified.
