import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { loadCases, parseCase } from './cases';
import { OVERLAY } from './checkout';

const base = 'a'.repeat(40);
const head = 'b'.repeat(40);

const expected = {
  file: 'src/page.ts',
  lines: [2, 4],
  keywords: ['off-by-one'],
  severity: 'important',
};

const caseJson = (fields: Record<string, unknown> = {}) =>
  JSON.stringify({ description: 'Counts the pages.', base, head, ...fields });

describe('parseCase', () => {
  it('reads a planted case with its patch', () => {
    expect(parseCase('last-page', caseJson({ expected }), 'a patch')).toEqual({
      id: 'last-page',
      description: 'Counts the pages.',
      base,
      head,
      plant: 'a patch',
      expected,
    });
  });

  it('reads a case whose defect is in the commit itself, with no patch', () => {
    expect(parseCase('last-page', caseJson({ expected }))).toEqual({
      id: 'last-page',
      description: 'Counts the pages.',
      base,
      head,
      expected,
    });
  });

  it('reads a clean case, which expects no finding', () => {
    expect(parseCase('clean-page', caseJson()).expected).toBeUndefined();
  });

  it('refuses a patch without an expected finding', () => {
    expect(() => parseCase('last-page', caseJson(), 'a patch')).toThrow(
      'Case last-page: it plants a defect with last-page.patch, so it needs an "expected" finding.',
    );
  });

  it.each([
    ['a short SHA as its base', { base: 'abc1234' }, '"base"'],
    ['a branch as its head', { head: 'main' }, '"head"'],
    ['no description', { description: '' }, '"description"'],
  ])('refuses a case with %s', (_name, fields, named) => {
    expect(() => parseCase('last-page', caseJson(fields))).toThrow(named);
  });

  it.each([
    ['no file', { file: '' }, 'needs a "file"'],
    ['one line', { lines: [2] }, 'needs "lines" as [first, last]'],
    ['lines out of order', { lines: [4, 2] }, 'needs "lines"'],
    ['no keywords', { keywords: [] }, 'needs "keywords"'],
    ['a keyword in capitals', { keywords: ['NaN'] }, 'needs "keywords"'],
    ['an unknown severity', { severity: 'blocker' }, 'needs a "severity"'],
  ])('refuses an expected finding with %s', (_name, fields, problem) => {
    expect(() =>
      parseCase(
        'last-page',
        caseJson({ expected: { ...expected, ...fields } }),
      ),
    ).toThrow(`Case last-page: its "expected" ${problem}`);
  });

  it('refuses an id that is not a plain file name', () => {
    expect(() => parseCase('../last-page', caseJson())).toThrow(
      'name a case file in lowercase letters, digits and "-"',
    );
  });
});

describe('the cases of the eval', () => {
  const cases = loadCases(path.join(import.meta.dirname, 'cases'));
  const planted = cases.filter((one) => one.expected);
  const clean = cases.filter((one) => !one.expected);

  it('has at least 10 planted cases and 3 clean ones', () => {
    expect(planted.length).toBeGreaterThanOrEqual(10);
    expect(clean.length).toBeGreaterThanOrEqual(3);
  });

  it('expects no finding in the agent setup a checkout replaces', () => {
    const replaced = planted
      .map((one) => one.expected?.file ?? '')
      .filter((file) =>
        OVERLAY.some((entry) => file === entry || file.startsWith(`${entry}/`)),
      );

    expect(replaced).toEqual([]);
  });
});
