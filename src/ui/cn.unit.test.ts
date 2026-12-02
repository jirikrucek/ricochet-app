import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cn, themeNames } from './cn';

// `cn` must know the custom names of the design system's @theme
// (src/styles/globals.css). Without them it reads `text-body-sm` as a text
// colour and a later colour class removes it (#209).
describe('cn keeps the design system classes of different groups', () => {
  it.each([
    [
      'text-body-sm text-popover-foreground',
      'text-body-sm text-popover-foreground',
    ],
    [
      'text-title-sm font-medium text-foreground',
      'text-title-sm font-medium text-foreground',
    ],
    [
      'text-primary-foreground text-body-sm',
      'text-primary-foreground text-body-sm',
    ],
  ])('%s', (input, expected) => {
    expect(cn(input)).toBe(expected);
  });
});

describe('cn merges the design system classes of one group', () => {
  it.each([
    ['text-body-sm text-caption', 'text-caption'],
    ['px-md px-base', 'px-base'],
    ['h-9 h-control-lg', 'h-control-lg'],
    ['mt-section mt-lg', 'mt-lg'],
    ['max-w-app-shell max-w-sm', 'max-w-sm'],
    ['text-body-sm text-[13px]', 'text-[13px]'],
  ])('%s', (input, expected) => {
    expect(cn(input)).toBe(expected);
  });
});

// A token added to globals.css and not to cn.ts brings #209 back for that
// token, and a name left in cn.ts after its token is gone misleads the next
// reader. This test makes both fail.
describe('cn knows exactly the names globals.css adds to the theme', () => {
  const css = readFileSync(
    path.resolve(import.meta.dirname, '../styles/globals.css'),
    'utf8',
  );

  function declared(prefix: string) {
    return [...css.matchAll(new RegExp(`^\\s*--${prefix}-([\\w-]+):`, 'gm'))]
      .map((match) => match[1])
      .sort();
  }

  it.each(['text', 'spacing', 'container'] as const)('%s', (key) => {
    expect(declared(key).length).toBeGreaterThan(0);
    expect([...themeNames[key]].sort()).toEqual(declared(key));
  });
});
