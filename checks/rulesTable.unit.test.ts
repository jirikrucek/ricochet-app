import { describe, expect, it } from 'vitest';

import { findOverlongCells } from './rulesTable';

const words = (count: number) =>
  Array.from({ length: count }, (_, index) => `w${index}`).join(' ');

const agents = (rows: string[]) =>
  [
    '# AGENTS.md',
    '',
    '## Rules',
    '',
    'Each rule says why it exists.',
    '',
    '| Rule | Why | Enforced by |',
    '| --- | --- | --- |',
    ...rows,
    '',
    'After the table.',
  ].join('\n');

describe('findOverlongCells', () => {
  it('passes cells within their budget', () => {
    expect(
      findOverlongCells(
        agents([`| Must ${words(39)} | ${words(30)} | ${words(25)} |`]),
      ),
    ).toEqual([]);
  });

  it('names the row and column of each cell over its budget', () => {
    expect(
      findOverlongCells(
        agents([
          '| Must use English | Shared language. | nothing |',
          `| Must leave merging to the human ${words(2)} | ${words(31)} | ${words(46)} |`,
        ]),
      ),
    ).toEqual([
      {
        line: 10,
        rule: 'Must leave merging to the human w0 w1',
        column: 'Why',
        words: 31,
        budget: 30,
      },
      {
        line: 10,
        rule: 'Must leave merging to the human w0 w1',
        column: 'Enforced by',
        words: 46,
        budget: 25,
      },
    ]);
  });

  it('counts an escaped pipe as part of its cell', () => {
    expect(
      findOverlongCells(agents([`| Must a \\| b | ${words(30)} | nothing |`])),
    ).toEqual([]);
  });

  it('fails loudly when the Rules section or its table is missing', () => {
    expect(() => findOverlongCells('# AGENTS.md\n')).toThrow(/Rules/);
    expect(() =>
      findOverlongCells('## Rules\n\nNo table.\n\n## Next\n\n| a |\n'),
    ).toThrow(/no table/);
  });

  it('fails loudly when a budgeted column is renamed', () => {
    expect(() =>
      findOverlongCells(
        '## Rules\n\n| Rule | Reason | Enforced by |\n| --- | --- | --- |\n| Must a | b | c |\n',
      ),
    ).toThrow(/no Why column/);
  });
});
