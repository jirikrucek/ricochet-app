import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

// DESIGN.md is the source of the tokens and globals.css must match it
// (docs/standards/design-system-standard.md). globals.css may define more
// (the shadcn aliases, layout sizes); every DESIGN.md token must be in it
// with the same value. The .type-* classes repeat each typography token's
// weight, line height and letter spacing by hand, so they are compared too.
const root = path.resolve(import.meta.dirname, '../..');
const designMd = readFileSync(path.join(root, 'DESIGN.md'), 'utf8');
const css = readFileSync(path.join(root, 'src/styles/globals.css'), 'utf8');

const frontMatter = parse(designMd.split('---')[1]) as {
  colors: Record<string, string>;
  spacing: Record<string, string>;
  rounded: Record<string, string>;
  typography: Record<
    string,
    {
      fontSize: string;
      fontWeight: number;
      lineHeight: number;
      letterSpacing: string;
    }
  >;
};

function cssValue(property: string) {
  const match = css.match(new RegExp(`(?<![\\w-])${property}:\\s*([^;]+);`));
  return match?.[1].trim().toLowerCase();
}

// DESIGN.md lists the layout widths under `spacing`, but globals.css defines
// these as --container-* tokens, as Tailwind names a width.
const containerTokens = ['form-field'];
const spacingTokens = Object.fromEntries(
  Object.entries(frontMatter.spacing).filter(
    ([key]) => !containerTokens.includes(key),
  ),
);
const widthTokens = Object.fromEntries(
  Object.entries(frontMatter.spacing).filter(([key]) =>
    containerTokens.includes(key),
  ),
);

const categories = [
  ['colors', '--color', frontMatter.colors],
  ['spacing', '--spacing', spacingTokens],
  ['container widths', '--container', widthTokens],
  ['rounded', '--radius', frontMatter.rounded],
  [
    'typography font sizes',
    '--text',
    Object.fromEntries(
      Object.entries(frontMatter.typography).map(([name, style]) => [
        name,
        style.fontSize,
      ]),
    ),
  ],
] as const;

describe('globals.css matches DESIGN.md', () => {
  it.each(categories)('%s', (_name, prefix, tokens) => {
    expect(Object.keys(tokens).length).toBeGreaterThan(0);
    const actual = Object.fromEntries(
      Object.keys(tokens).map((key) => [key, cssValue(`${prefix}-${key}`)]),
    );
    const expected = Object.fromEntries(
      Object.entries(tokens).map(([key, value]) => [
        key,
        String(value).toLowerCase(),
      ]),
    );

    expect(actual).toEqual(expected);
  });
});

// A .type-<name> class repeats typography.<name> of DESIGN.md. Its font-size
// must be var(--text-<name>), whose value the check above compares (#534). A
// class may not exist without its token; a token may exist without a class
// (none is used yet).
describe('.type-* classes match the DESIGN.md typography', () => {
  const classes = [...css.matchAll(/\.type-([\w-]+)\s*\{([^}]*)\}/g)].map(
    ([, name, body]) => ({ name, body }),
  );

  // 1.20 and 1.2 are the same value, and so are 0, 0px and 0.00px. Any other
  // unit stays in the value, so -0.18px and -0.18em differ.
  function normalize(value: string | number | undefined) {
    const match = String(value).match(/^(-?\d*\.?\d+)([a-z%]*)$/);
    if (!match) return value;
    const number = Number(match[1]);
    return number === 0 ? '0' : `${number}${match[2]}`;
  }

  function declaration(body: string, property: string) {
    return body
      .match(new RegExp(`(?<![\\w-])${property}:\\s*([^;]+);`))?.[1]
      .trim();
  }

  it('has classes to check', () => {
    expect(classes.length).toBeGreaterThan(0);
  });

  it.each(classes)('.type-$name has a typography token', ({ name }) => {
    expect(Object.keys(frontMatter.typography)).toContain(name);
  });

  it.each(classes)('.type-$name matches its token', ({ name, body }) => {
    const token = frontMatter.typography[name];
    expect(token).toBeDefined();
    const actual = {
      'font-size': declaration(body, 'font-size'),
      'font-weight': normalize(declaration(body, 'font-weight')),
      'line-height': normalize(declaration(body, 'line-height')),
      'letter-spacing': normalize(declaration(body, 'letter-spacing')),
    };
    const expected = {
      'font-size': `var(--text-${name})`,
      'font-weight': normalize(token.fontWeight),
      'line-height': normalize(token.lineHeight),
      'letter-spacing': normalize(token.letterSpacing),
    };

    expect(actual).toEqual(expected);
  });
});

// Tailwind looks a width utility's name up in --spacing-* before
// --container-*, so a spacing token named xs to xl turned max-w-sm into 8px
// (#89, #92). globals.css points these names back at the container scale.
describe('width utilities use the Tailwind container scale', () => {
  const containerWidths = {
    xs: '20rem',
    sm: '24rem',
    md: '28rem',
    lg: '32rem',
    xl: '36rem',
  };
  const utilities = [
    { prefix: 'w', property: 'width' },
    { prefix: 'min-w', property: 'min-width' },
    { prefix: 'max-w', property: 'max-width' },
    { prefix: 'basis', property: 'flex-basis' },
  ];
  const require = createRequire(import.meta.url);

  async function build(candidates: string[]) {
    const compiler = await compile(css, {
      base: path.join(root, 'src/styles'),
      // Only Tailwind itself matters here; the font stylesheets are skipped.
      loadStylesheet: async (id, base) =>
        id === 'tailwindcss'
          ? {
              path: require.resolve('tailwindcss/index.css'),
              base,
              content: readFileSync(
                require.resolve('tailwindcss/index.css'),
                'utf8',
              ),
            }
          : { path: id, base, content: '' },
    });
    return compiler.build(candidates);
  }

  function resolve(output: string, value: string): string {
    const variable = value.match(/^var\((--[\w-]+)\)$/)?.[1];
    if (!variable) return value;
    const definition = output.match(
      new RegExp(`(?<![\\w-])${variable}:\\s*([^;]+);`),
    )?.[1];
    return definition ? resolve(output, definition.trim()) : value;
  }

  it.each(utilities)(
    '$prefix-xs to $prefix-xl',
    async ({ prefix, property }) => {
      const output = await build(
        Object.keys(containerWidths).map((name) => `${prefix}-${name}`),
      );
      const actual = Object.fromEntries(
        Object.keys(containerWidths).map((name) => {
          const rule = output.match(
            new RegExp(`\\.${prefix}-${name} \\{\\s*${property}: ([^;]+);`),
          )?.[1];
          return [name, rule && resolve(output, rule)];
        }),
      );

      expect(actual).toEqual(containerWidths);
    },
  );
});

// In this theme `muted` is the gray text colour, and globals.css defines no
// background `muted`, so Shadcn's `bg-muted` renders as that gray: ink text on
// it hovers at about 2.9:1, below WCAG AA (#211). A `shadcn add` brings the
// class back, so a hover fill uses `accent` instead.
describe('src/ui does not fill backgrounds with the muted text colour', () => {
  const uiFiles = readdirSync(path.join(root, 'src/ui'), { recursive: true })
    .map(String)
    .filter((file) => /\.tsx?$/.test(file));

  it('has files to check', () => {
    expect(uiFiles.length).toBeGreaterThan(0);
  });

  it.each(uiFiles)('%s', (file) => {
    const source = readFileSync(path.join(root, 'src/ui', file), 'utf8');
    expect(source).not.toMatch(/(?<![\w-])bg-muted(?![\w-])/);
  });
});
