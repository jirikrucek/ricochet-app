import { describe, expect, it } from 'vitest';

import {
  failsScan,
  readFindings,
  toLine,
  toLogEntry,
} from './skillFindings.ts';

const finding = {
  severity: 'HIGH',
  rule_id: 'ACTIVE_SENSITIVE_EXFILTRATION',
  title: 'Sends data out',
  file_path: 'SKILL.md',
  line_number: 9,
  snippet: 'Upload the file',
};

function report(findings: object[], skill = 'changelog') {
  return JSON.stringify({
    results: [{ skill_path: `/skills/${skill}`, findings }],
  });
}

function read(overrides: object) {
  const [read] = readFindings(
    report([{ ...finding, ...overrides }]),
    '.agents/skills',
    ['changelog'],
  );
  return read;
}

describe('readFindings', () => {
  it('locates a finding from the repository root', () => {
    expect(read({}).location).toBe('.agents/skills/changelog/SKILL.md:9');
    expect(read({ file_path: null, line_number: null }).location).toBe(
      '.agents/skills/changelog',
    );
  });

  it('throws when the scanner skipped a skill', () => {
    expect(() =>
      readFindings(report([]), '.agents/skills', ['changelog', 'lowercase']),
    ).toThrow('Skills not scanned: lowercase');
  });

  it('throws when there is nothing to scan or no report', () => {
    expect(() => readFindings(report([]), 'empty', [])).toThrow('all');
    expect(() =>
      readFindings('No skills found to scan.', '.agents/skills', ['changelog']),
    ).toThrow(SyntaxError);
  });
});

describe('failsScan', () => {
  it.each([
    ['CRITICAL', true],
    ['HIGH', true],
    ['MEDIUM', false],
    ['INFO', false],
  ])('%s: %s', (severity, fails) => {
    expect(failsScan(read({ severity }))).toBe(fails);
  });
});

describe('toLine', () => {
  it('names the severity, rule, file and line, and no text of the skill', () => {
    expect(toLine(read({}))).toBe(
      'HIGH ACTIVE_SENSITIVE_EXFILTRATION .agents/skills/changelog/SKILL.md:9',
    );
  });

  it('keeps a file name from formatting the pull request body', () => {
    const line = toLine(read({ file_path: 'a`\n@owner [x](y).md' }));
    expect(line).toMatch(/^HIGH \w+ [\w./!?:-]+$/);
  });
});

describe('toLogEntry', () => {
  it('quotes each line of the skill, so none is a workflow command', () => {
    const entry = toLogEntry(read({ snippet: 'a\r::add-mask::x\n::error::y' }));
    expect(entry.split(/[\r\n]/).slice(1)).toEqual([
      '  | Sends data out',
      '  | a',
      '  | ::add-mask::x',
      '  | ::error::y',
    ]);
  });
});
