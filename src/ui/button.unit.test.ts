import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';

import { buttonVariants } from './button';

const root = path.resolve(import.meta.dirname, '../..');
const css = readFileSync(path.join(root, 'src/styles/globals.css'), 'utf8');
const require = createRequire(import.meta.url);

// Compiles Tailwind utilities against globals.css, as the app's build does.
async function build(candidates: string[]) {
  const tailwind = require.resolve('tailwindcss/index.css');
  const compiler = await compile(css, {
    base: path.join(root, 'src/styles'),
    // Only Tailwind itself matters here; the font stylesheets are skipped.
    loadStylesheet: async (id, base) =>
      id === 'tailwindcss'
        ? { path: tailwind, base, content: readFileSync(tailwind, 'utf8') }
        : { path: id, base, content: '' },
  });
  return compiler.build(candidates);
}

// Follows var(--x) through the compiled CSS to the value it ends at.
function resolve(output: string, value: string): string {
  const variable = value.match(/^var\((--[\w-]+)\)$/)?.[1];
  if (!variable) return value.toLowerCase();
  const definition = output.match(
    new RegExp(`(?<![\\w-])${variable}:\\s*([^;]+);`),
  )?.[1];
  return definition ? resolve(output, definition.trim()) : value;
}

// A hover rule's value of `property`, such as background-color.
function hoverValue(output: string, property: string) {
  return output.match(
    new RegExp(`\\.hover\\\\:[\\w-]+:hover \\{\\s*${property}: ([^;]+);`),
  )?.[1];
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// The page links (ghost and outline) and the Retry button (outline) hover with
// the light fill of the design system, not the gray text colour, so their text
// stays at WCAG AA contrast (#211).
describe('hovered outline and ghost buttons keep their text readable', () => {
  it.each(['outline', 'ghost'] as const)('%s', async (variant) => {
    const hoverClasses = buttonVariants({ variant })
      .split(/\s+/)
      .filter((name) => name.startsWith('hover:'));
    const output = await build(hoverClasses);
    const lightHoverFill = resolve(output, 'var(--color-surface-strong)');
    const ink = resolve(output, 'var(--color-ink)');

    const fillValue = hoverValue(output, 'background-color');
    const fill = fillValue && resolve(output, fillValue);
    // Without a hover colour the text keeps the page's ink.
    const textValue = hoverValue(output, 'color');
    const text = textValue ? resolve(output, textValue) : ink;

    expect(lightHoverFill).toMatch(/^#[0-9a-f]{6}$/);
    expect(fill).toBe(lightHoverFill);
    expect(text).toMatch(/^#[0-9a-f]{6}$/);
    expect(contrast(lightHoverFill, text)).toBeGreaterThanOrEqual(4.5);
  });
});
