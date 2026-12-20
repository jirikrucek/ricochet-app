import { describe, expect, it } from 'vitest';

import { bundleFiles, checkBundleSize } from './bundleSize';

describe('bundleFiles', () => {
  it('lists module scripts and modulepreload links once each, in order', () => {
    const html = `<!doctype html>
      <head>
        <link rel="icon" href="/favicon.svg" />
        <script type="module" crossorigin src="/assets/index-a.js"></script>
        <link rel="modulepreload" crossorigin href="/assets/react-b.js">
        <link rel="modulepreload" href='/assets/ui-c.js' />
        <link rel="modulepreload" crossorigin href="/assets/react-b.js">
        <link rel="stylesheet" crossorigin href="/assets/index-d.css">
      </head>`;

    expect(bundleFiles(html)).toEqual([
      '/assets/index-a.js',
      '/assets/react-b.js',
      '/assets/ui-c.js',
    ]);
  });

  it('skips scripts that are not modules and links that do not preload', () => {
    const html = `
      <script src="/plain.js"></script>
      <script type="text/javascript" src="/legacy.js"></script>
      <script type="module">inline()</script>
      <link rel="preload" href="/font.woff2" as="font">
      <link rel="prefetch modulepreload" href="/both.js">`;

    expect(bundleFiles(html)).toEqual(['/both.js']);
  });
});

describe('checkBundleSize', () => {
  const files = [
    { file: '/assets/small.js', bytes: 1_200 },
    { file: '/assets/big.js', bytes: 98_000 },
  ];

  it('passes a total under the budget', () => {
    const { total, over } = checkBundleSize(files, 100_000);

    expect(total).toBe(99_200);
    expect(over).toBe(false);
  });

  it('passes a total equal to the budget', () => {
    expect(checkBundleSize(files, 99_200).over).toBe(false);
  });

  it('fails a total over the budget', () => {
    expect(checkBundleSize(files, 99_199).over).toBe(true);
  });

  it('names the total rounded up to the next 10 KB when the budget is above it', () => {
    const shrunk = [{ file: '/assets/index.js', bytes: 228_979 }];

    expect(checkBundleSize(shrunk, 240_000).lowerTo).toBe(230_000);
    expect(checkBundleSize(shrunk, 230_000).lowerTo).toBeUndefined();
  });

  it('keeps a total that is a multiple of 10 KB as it is', () => {
    const exact = [{ file: '/assets/index.js', bytes: 230_000 }];

    expect(checkBundleSize(exact, 230_000).lowerTo).toBeUndefined();
    expect(checkBundleSize(exact, 240_000).lowerTo).toBe(230_000);
  });

  it('rounds a total one byte above a multiple of 10 KB up', () => {
    const above = [{ file: '/assets/index.js', bytes: 230_001 }];

    expect(checkBundleSize(above, 250_000).lowerTo).toBe(240_000);
  });

  it('leaves no room to lower a budget the total exceeds', () => {
    expect(checkBundleSize(files, 99_199).lowerTo).toBeUndefined();
  });

  it('prints each file largest first, then the total and the budget', () => {
    expect(checkBundleSize(files, 100_000).lines).toEqual([
      ' 98,000  /assets/big.js',
      '  1,200  /assets/small.js',
      ' 99,200  total, gzipped',
      '100,000  budget',
    ]);
  });
});
