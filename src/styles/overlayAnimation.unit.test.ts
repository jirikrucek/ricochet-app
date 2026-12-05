import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';

// The Shadcn overlays in src/ui (popover, select, tooltip) carry the
// tw-animate-css classes animate-in, fade-in-0, zoom-in-95 and the like. They
// only produce CSS when globals.css imports the package, which it once did not
// (#295): the classes were there and the overlays opened with no animation.
const root = path.resolve(import.meta.dirname, '../..');
const css = readFileSync(path.join(root, 'src/styles/globals.css'), 'utf8');
const require = createRequire(import.meta.url);

// tw-animate-css exports only a `style` condition, which require.resolve can't
// follow, so its stylesheet is named by path.
const stylesheets: Record<string, string> = {
  tailwindcss: require.resolve('tailwindcss/index.css'),
  'tw-animate-css': path.join(
    root,
    'node_modules/tw-animate-css/dist/tw-animate.css',
  ),
};

async function build(candidates: string[]) {
  const compiler = await compile(css, {
    base: path.join(root, 'src/styles'),
    // Only Tailwind and its animation plugin matter here; the font
    // stylesheets are skipped.
    loadStylesheet: async (id, base) => {
      const file = stylesheets[id];
      if (!file) return { path: id, base, content: '' };
      return { path: file, base, content: readFileSync(file, 'utf8') };
    },
  });
  return compiler.build(candidates);
}

describe('overlay animation classes', () => {
  it.each([
    ['animate-in', /\.animate-in \{[^}]*animation: enter /],
    ['animate-out', /\.animate-out \{[^}]*animation: exit /],
    ['fade-in-0', /\.fade-in-0 \{[^}]*--tw-enter-opacity: 0/],
    ['fade-out-0', /\.fade-out-0 \{[^}]*--tw-exit-opacity: 0/],
    ['zoom-in-95', /\.zoom-in-95 \{[^}]*--tw-enter-scale: \.95/],
    ['zoom-out-95', /\.zoom-out-95 \{[^}]*--tw-exit-scale: \.95/],
    [
      'slide-in-from-top-2',
      /\.slide-in-from-top-2 \{[^}]*--tw-enter-translate-y/,
    ],
  ])('%s produces a rule', async (candidate, rule) => {
    const output = await build([candidate]);
    expect(output).toMatch(rule);
  });

  it.each([
    ['data-open:animate-in', 'animate-in'],
    ['data-closed:animate-out', 'animate-out'],
  ])(
    '%s is switched off for a visitor who prefers reduced motion',
    async (candidate, name) => {
      const output = await build([candidate]);
      expect(output).toMatch(
        new RegExp(
          `@media \\(prefers-reduced-motion: reduce\\) \\{[^@]*\\[class\\*=['"]?${name}['"]?\\][^@]*animation: none !important;`,
        ),
      );
    },
  );
});
