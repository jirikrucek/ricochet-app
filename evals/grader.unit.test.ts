import { describe, expect, it } from 'vitest';

import { type Expected, findingsOf, grade } from './grader';

const expected: Expected = {
  file: 'src/players/page.ts',
  lines: [40, 46],
  keywords: ['off-by-one', 'last page'],
  severity: 'important',
};

type BlockFinding = {
  file?: string;
  line?: number | string;
  endLine?: number;
  severity?: string;
  issue?: string;
};

const found: BlockFinding = {
  file: 'src/players/page.ts',
  line: 42,
  severity: 'important',
  issue: 'The range is off-by-one, so the last page drops a player.',
};

/** A report as a lens writes it: prose, then the findings block. */
const report = (...findings: BlockFinding[]) =>
  [
    '## Findings',
    '',
    'Some prose about the diff.',
    '',
    '```json',
    JSON.stringify({ findings }),
    '```',
  ].join('\n');

describe('findingsOf', () => {
  it('reads the last json block of a report', () => {
    const text = [
      '```json',
      '{"findings": [{"file": "a.ts", "line": 1, "severity": "critical", "issue": "an example"}]}',
      '```',
      report(found),
    ].join('\n');

    expect(findingsOf(text)).toEqual([
      {
        file: 'src/players/page.ts',
        lines: [42, 42],
        severity: 'important',
        issue: found.issue,
      },
    ]);
  });

  it('reads a line given as a number, a string or a range', () => {
    const lines = (finding: BlockFinding) =>
      findingsOf(report(finding))?.[0].lines;

    expect(lines({ line: 7 })).toEqual([7, 7]);
    expect(lines({ line: '7' })).toEqual([7, 7]);
    expect(lines({ line: '7-12' })).toEqual([7, 12]);
    expect(lines({ line: 7, endLine: 12 })).toEqual([7, 12]);
    expect(lines({})).toBeUndefined();
  });

  it('reads no severity from a word the brief does not name', () => {
    expect(
      findingsOf(report({ ...found, severity: 'blocker' }))?.[0].severity,
    ).toBeUndefined();
  });

  it('reads a severity written with a capital', () => {
    expect(
      findingsOf(report({ ...found, severity: 'Critical' }))?.[0].severity,
    ).toBe('critical');
  });

  it('reads a block whose finding quotes a code fence', () => {
    const quoting = { ...found, issue: 'The doc opens a ``` fence twice.' };

    expect(findingsOf(report(quoting))?.[0].issue).toBe(quoting.issue);
  });

  it('reads a block that is indented, as under a list item', () => {
    const indented = report(found)
      .split('\n')
      .map((line) => `   ${line}`)
      .join('\n');

    expect(findingsOf(indented)?.[0].file).toBe(found.file);
  });

  it.each([
    ['no json block', 'The diff is clean.'],
    ['a block that is not JSON', '```json\n{findings: none}\n```'],
    ['a block without findings', '```json\n{"result": []}\n```'],
    [
      'a finding beside an entry that is null',
      '```json\n{"findings": [{"severity": "suggestion"}, null]}\n```',
    ],
    [
      'a finding beside an entry that is a word',
      '```json\n{"findings": [{"severity": "suggestion"}, "critical"]}\n```',
    ],
  ])('reads nothing from a report with %s', (_name, text) => {
    expect(findingsOf(text)).toBeUndefined();
  });
});

describe('grade, on a planted case', () => {
  it('passes a report that finds the defect', () => {
    expect(grade(expected, report(found))).toEqual({
      pass: true,
      reason: 'found as important',
    });
  });

  it('passes when another finding sits beside the defect', () => {
    const other = { ...found, file: 'src/other.ts', issue: 'A long name.' };

    expect(grade(expected, report(other, found)).pass).toBe(true);
  });

  it('fails a report that misses the defect', () => {
    expect(grade(expected, report())).toEqual({
      pass: false,
      reason: 'no finding in src/players/page.ts',
    });
  });

  it('fails a report that names the defect in the wrong file', () => {
    const wrongFile = { ...found, file: 'src/players/table.ts' };

    expect(grade(expected, report(wrongFile))).toEqual({
      pass: false,
      reason: 'no finding in src/players/page.ts',
    });
  });

  it('fails a finding outside the line window', () => {
    expect(grade(expected, report({ ...found, line: 47 }))).toEqual({
      pass: false,
      reason: 'no finding at lines 40-46 of src/players/page.ts',
    });
  });

  it('passes a finding whose line range reaches into the window', () => {
    const range = { ...found, line: 30, endLine: 40 };

    expect(grade(expected, report(range)).pass).toBe(true);
  });

  it('fails a finding at the defect that names something else', () => {
    const unrelated = { ...found, issue: 'The variable name is unclear.' };

    expect(grade(expected, report(unrelated))).toEqual({
      pass: false,
      reason:
        'the findings at lines 40-46 of src/players/page.ts name none of: off-by-one, last page',
    });
  });

  it('finds a keyword only at the start of a word', () => {
    const sync: Expected = { ...expected, keywords: ['sync', '||'] };
    const issue = (text: string) => report({ ...found, issue: text });

    expect(grade(sync, issue('The handler should be async.')).pass).toBe(false);
    expect(grade(sync, issue('The copy goes out of sync.')).pass).toBe(true);
    expect(grade(sync, issue('Syncing twice.')).pass).toBe(true);
    expect(grade(sync, issue('It joins with a||b.')).pass).toBe(true);
  });

  it.each(['suggestion', 'critical'])(
    'passes the defect found one severity step off, as %s',
    (severity) => {
      expect(grade(expected, report({ ...found, severity }))).toEqual({
        pass: true,
        reason: `found as ${severity}`,
      });
    },
  );

  it('fails the defect found two severity steps off', () => {
    const critical: Expected = { ...expected, severity: 'critical' };

    expect(
      grade(critical, report({ ...found, severity: 'suggestion' })),
    ).toEqual({
      pass: false,
      reason:
        'the defect is found, but as suggestion, more than one step from critical',
    });
  });

  it('accepts the file with a leading ./', () => {
    const dotted = { ...found, file: './src/players/page.ts' };

    expect(grade(expected, report(dotted)).pass).toBe(true);
  });

  it('fails a report without a findings block', () => {
    expect(grade(expected, 'The range is off-by-one.')).toEqual({
      pass: false,
      reason: 'the report has no findings block',
    });
  });
});

describe('grade, on a clean case', () => {
  it('passes a report without findings', () => {
    expect(grade(undefined, report())).toEqual({
      pass: true,
      reason: 'no finding above a suggestion',
    });
  });

  it('passes a report with only suggestions', () => {
    const suggestion = { ...found, severity: 'suggestion' };

    expect(grade(undefined, report(suggestion)).pass).toBe(true);
  });

  it.each(['important', 'critical', 'Critical', 'blocker', undefined])(
    'fails a report with a finding whose severity is %s',
    (severity) => {
      expect(grade(undefined, report({ ...found, severity }))).toEqual({
        pass: false,
        reason:
          '1 finding(s) that are not suggestions on a clean diff, the first in src/players/page.ts',
      });
    },
  );

  it('fails a report without a findings block', () => {
    expect(grade(undefined, 'Nothing to report.').pass).toBe(false);
  });

  it('fails a report whose findings block has an entry that is no finding', () => {
    const unreadable =
      '```json\n{"findings": [{"severity": "suggestion"}, "critical"]}\n```';

    expect(grade(undefined, unreadable)).toEqual({
      pass: false,
      reason: 'the report has no findings block',
    });
  });
});
