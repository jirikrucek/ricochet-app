// The names `@theme` in src/styles/globals.css adds to Tailwind's scales. `cn`
// only knows Tailwind's own, so without them it reads `text-body-sm` as a text
// colour that a later colour class removes, and treats `px-md` and `px-base`
// as unrelated (#209). A unit test fails when this list and globals.css differ.
// Exported for the drift test in cn.unit.test.ts.
//
// The `cn` build plugin (tools/vite/cnTables.ts) loads this file with Node, not
// Vite, to compile the tables src/ui/cn.ts uses: keep it free of imports and of
// syntax Node can't strip from TypeScript, such as enums.
export const themeNames = {
  // --text-*: font sizes
  text: [
    'display-xl',
    'display-lg',
    'display-md',
    'display-sm',
    'title-md',
    'title-sm',
    'rating-display',
    'body-md',
    'body-sm',
    'caption',
    'caption-sm',
    'badge',
    'micro-label',
    'uppercase-tag',
    'button-md',
    'button-sm',
    'link',
    'nav-link',
  ],
  // --spacing-*: margins, paddings, gaps, heights and sizes
  spacing: [
    'xxs',
    'xs',
    'sm',
    'md',
    'base',
    'lg',
    'xl',
    'xxl',
    'section',
    'control-lg',
    'nav-height',
  ],
  // --container-*: widths
  container: ['app-shell', 'form-field'],
};

// What the build plugin adds to `cn`'s default tables: the theme names, and the
// `type-*` classes of the typography group.
export default {
  extend: {
    theme: themeNames,
    classGroups: { typography: [{ type: themeNames.text }] },
  },
};
