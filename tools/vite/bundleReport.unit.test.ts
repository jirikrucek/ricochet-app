import { describe, expect, it } from 'vitest';

import {
  APP_CODE,
  attributeBytes,
  mergeBytes,
  packageOf,
  reportLines,
  UNMAPPED,
} from './bundleReport';

const BASE64 =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** One number as a base64 variable-length quantity, the sourcemap encoding. */
function vlq(number: number): string {
  let rest = number < 0 ? (-number << 1) | 1 : number << 1;
  let encoded = '';
  do {
    const digit = rest & 31;
    rest >>>= 5;
    encoded += BASE64[rest > 0 ? digit | 32 : digit];
  } while (rest > 0);
  return encoded;
}

/**
 * The `mappings` of a sourcemap from lines of `[column, source]` pairs, with
 * `source` undefined for a segment that has none. Each source maps to its
 * line 0, column 0, so only the deltas of the source index matter.
 */
function mappings(lines: [number, number | undefined][][]): string {
  let source = 0;
  return lines
    .map((segments) => {
      let column = 0;
      return segments
        .map(([at, index]) => {
          const delta = vlq(at - column);
          column = at;
          if (index === undefined) return delta;
          const sourceDelta = vlq(index - source);
          source = index;
          return `${delta}${sourceDelta}${vlq(0)}${vlq(0)}`;
        })
        .join(',');
    })
    .join(';');
}

const sources = [
  '../node_modules/react/index.js',
  '../node_modules/@sentry/core/build/index.js',
  '../src/main.tsx',
];

describe('packageOf', () => {
  it.each([
    ['../node_modules/react/cjs/react.js', 'react'],
    ['../../node_modules/@sentry/core/build/esm/index.js', '@sentry/core'],
    ['../node_modules/a/node_modules/b/index.js', 'b'],
    ['..\\node_modules\\@base-ui\\react\\index.js', '@base-ui/react'],
    ['../src/main.tsx', APP_CODE],
    ['\0vite/preload-helper.js', APP_CODE],
  ])('maps %s to %s', (source, expected) => {
    expect(packageOf(source)).toBe(expected);
  });
});

describe('attributeBytes', () => {
  it('attributes each segment up to the next one to its package', () => {
    //                 0         1         2
    //                 0123456789012345678901234
    const code = 'AAAAABBBBBBCCCCCCCCCCCCC';
    const map = {
      sources,
      mappings: mappings([
        [
          [0, 0],
          [5, 1],
          [11, 2],
        ],
      ]),
    };

    expect(attributeBytes(code, map)).toEqual(
      new Map([
        ['react', 5],
        ['@sentry/core', 6],
        [APP_CODE, 13],
      ]),
    );
  });

  it('counts line breaks to the last segment of their line, and bytes, not characters', () => {
    // "é" is two bytes, "→" three.
    const code = 'aé\n→b';
    const map = {
      sources,
      mappings: mappings([[[0, 0]], [[0, 1]]]),
    };

    expect(attributeBytes(code, map)).toEqual(
      new Map([
        ['react', 4],
        ['@sentry/core', 4],
      ]),
    );
  });

  it('leaves bytes with no source unmapped', () => {
    // Line 0 starts before its first segment, line 1 has a segment with no
    // source, line 2 has no segment.
    const code = 'xxAAA\nBBB\nCCC';
    const map = {
      sources,
      mappings: mappings([[[2, 0]], [[0, undefined]], []]),
    };

    expect(attributeBytes(code, map)).toEqual(
      new Map([
        [UNMAPPED, 2 + 4 + 3],
        ['react', 4],
      ]),
    );
  });

  it('adds up to the bytes of the code', () => {
    const code = 'one;two\nthree\n\nfour';
    const map = {
      sources,
      mappings: mappings([
        [
          [0, 2],
          [4, 0],
        ],
        [[1, 1]],
      ]),
    };

    const total = [...attributeBytes(code, map).values()].reduce(
      (sum, bytes) => sum + bytes,
      0,
    );
    expect(total).toBe(Buffer.byteLength(code));
  });

  it('rejects a segment that names a source the map lacks', () => {
    const map = {
      sources: ['../src/main.tsx'],
      mappings: mappings([[[0, 3]]]),
    };

    expect(() => attributeBytes('abc', map)).toThrow(/source 3/);
  });
});

describe('mergeBytes and reportLines', () => {
  it('adds the chunks up and prints each package largest first, then the total', () => {
    const merged = mergeBytes([
      new Map([
        ['react', 1_000],
        [APP_CODE, 300],
      ]),
      new Map([
        ['react', 500],
        ['@sentry/core', 2_000],
      ]),
    ]);

    expect(reportLines(merged)).toEqual([
      '2,000  @sentry/core',
      '1,500  react',
      '  300  app code',
      '3,800  total, minified',
    ]);
  });
});
