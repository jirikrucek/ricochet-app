// The custom ESLint rule behind `project/design-tokens`: the class names in
// string and template literals use the design tokens. See
// docs/standards/design-system-standard.md.

import { readFileSync } from 'node:fs';

const globalsCss = readFileSync(
  new URL('../../src/styles/globals.css', import.meta.url),
  'utf8',
);

// Spacing token names by their pixel value.
const spacingTokens = new Map(
  [...globalsCss.matchAll(/--spacing-([\w-]+):\s*(\d+)px;/g)].map(
    ([, name, pixels]) => [Number(pixels), name],
  ),
);

// A banned breakpoint, its max- and not- forms, or an arbitrary min-[…] or
// max-[…] one. `tablet`, and its max- and not- forms, are the one allowed.
const breakpoint =
  /^(?:not-)?(?:(?:max-)?(?:sm|md|lg|xl|2xl)|(?:min|max)-\[.+\])$/;
// A named weight, an arbitrary `font-[600]` or a `[font-weight:600]` property.
const fontWeight =
  /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[\d+\])$|^\[font-weight:/;
const smallText = /^text-(?:xs|sm)(?:\/.*)?$/;
const mutedBackground = /^bg-muted(?:\/.*)?$/;
// A hex colour where an arbitrary value holds one, not in a selector such as
// a[href="#add"] or a reference such as url(#add).
const hexColour =
  /\[(?:[^\]]*[:_,( ])?(?<!url\()#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![a-z\d-])/i;

// A numeric or arbitrary value. A fraction, a keyword, a token name and a
// (--variable) don't match.
const value = String.raw`-(\d+(?:\.\d+)?|px|\[.+\])$`;
// Margins, paddings and gaps take a token, rounded up where none matches.
const spacingUtility = new RegExp(
  String.raw`^((?:scroll-)?[mp](?:bs|be|[xytrblse])?|gap(?:-[xy])?|space-[xy])` +
    value,
);
// Sizes, insets and transforms take a token only where one matches exactly.
const sizeUtility = new RegExp(
  String.raw`^(size|(?:(?:min|max)-)?(?:[wh]|inline|block)|basis|inset(?:-(?:bs|be|[xyse]))?|top|right|bottom|left|start|end|translate(?:-[xyz])?)` +
    value,
);
// Width utilities named xs to xl keep Tailwind's container scale (globals.css),
// so a token of those names is written as a variable there.
const containerUtility = /^(?:(?:min|max)-)?(?:w|inline)$|^basis$/;
const containerName = /^(?:xs|sm|md|lg|xl)$/;

// The pixels of a value, or undefined for an expression such as calc().
function toPixels(amount) {
  if (amount === 'px') return 1;
  if (!amount.startsWith('[')) return Number(amount) * 4;
  const [, number, unit] = amount.match(/^\[-?(\d*\.?\d+)(px|rem)?\]$/) ?? [];
  if (unit) return Number(number) * (unit === 'rem' ? 16 : 1);
  return Number(number) === 0 ? 0 : undefined;
}

// The `:` outside brackets separate the variants from the utility.
function splitVariants(className) {
  const parts = [''];
  let depth = 0;
  for (const character of className) {
    if (character === '[' || character === '(') depth += 1;
    if (character === ']' || character === ')') depth -= 1;
    if (character === ':' && depth === 0) parts.push('');
    else parts[parts.length - 1] += character;
  }
  return { variants: parts.slice(0, -1), utility: parts.at(-1) };
}

function findProblem(utility, className) {
  const spacing = utility.replace(/^-/, '').match(spacingUtility);
  const match = spacing ?? utility.replace(/^-/, '').match(sizeUtility);
  if (!match) return undefined;

  const [, prefix, amount] = match;
  const pixels = toPixels(amount);
  const token = spacingTokens.get(pixels);
  if (token) {
    const negative = utility.startsWith('-') || amount.startsWith('[-');
    const suffix =
      containerUtility.test(prefix) && containerName.test(token)
        ? `(--spacing-${token})`
        : token;
    return {
      messageId: 'token',
      data: {
        className,
        token: `${negative ? '-' : ''}${prefix}-${suffix}`,
      },
    };
  }

  // A variable's name may hold digits, so it isn't read as a length.
  const isLength =
    pixels === undefined
      ? /[1-9]/.test(amount.replace(/var\(--[\w-]+/g, ''))
      : pixels !== 0;
  if (spacing && isLength) {
    return { messageId: 'spacing', data: { className } };
  }
  return undefined;
}

function findProblems(className) {
  const { variants, utility: marked } = splitVariants(className);
  const utility = marked.replace(/^!|!$/g, '');
  return [
    variants.some((variant) => breakpoint.test(variant)) && {
      messageId: 'breakpoint',
    },
    fontWeight.test(utility) && { messageId: 'fontWeight' },
    smallText.test(utility) && { messageId: 'textSize' },
    mutedBackground.test(utility) && { messageId: 'mutedBackground' },
    hexColour.test(utility) && { messageId: 'hexColour' },
    findProblem(utility, className),
  ]
    .filter(Boolean)
    .map(({ messageId, data }) => ({
      messageId,
      data: { className, ...data },
    }));
}

export const designTokens = {
  meta: {
    schema: [],
    messages: {
      breakpoint:
        "'{{className}}': use 'tablet:', the one breakpoint DESIGN.md lists.",
      fontWeight:
        "'{{className}}' sets a raw font weight: a type-* class gives a text style its weight.",
      textSize:
        "'{{className}}' is not in the type scale: use a type-* class instead.",
      mutedBackground:
        "'{{className}}' fills with the gray text colour: use 'bg-accent'.",
      hexColour:
        "'{{className}}' holds a hex colour: use a colour token of DESIGN.md.",
      token: "Use '{{token}}' instead of '{{className}}'.",
      spacing:
        "'{{className}}' is not a spacing token: use one, rounding up where none matches.",
    },
  },
  create(context) {
    function check(node, text) {
      for (const className of text.split(/\s+/)) {
        for (const problem of findProblems(className)) {
          context.report({ node, ...problem });
        }
      }
    }

    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? '');
      },
    };
  },
};
