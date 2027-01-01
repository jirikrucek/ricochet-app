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

function readOne(overrides: object) {
  const [found] = readFindings(
    report([{ ...finding, ...overrides }]),
    '.agents/skills',
    ['changelog'],
  );
  return found;
}

describe('readFindings', () => {
  it('locates a finding from the repository root', () => {
    expect(readOne({}).location).toBe('.agents/skills/changelog/SKILL.md:9');
    expect(readOne({ file_path: null, line_number: null }).location).toBe(
      '.agents/skills/changelog',
    );
  });

  it('keeps a nested skill apart from a skipped one of the same name', () => {
    const json = JSON.stringify({
      results: [
        { skill_path: '/skills/changelog', findings: [] },
        { skill_path: '/skills/changelog/notes', findings: [finding] },
      ],
    });
    expect(() =>
      readFindings(json, '.agents/skills', ['changelog', 'notes']),
    ).toThrow('Skills not scanned: notes');
    const [nested] = readFindings(json, '.agents/skills', ['changelog']);
    expect(nested.location).toBe('.agents/skills/changelog/notes/SKILL.md:9');
  });

  it('throws when the scanner skipped a skill', () => {
    expect(() =>
      readFindings(report([]), '.agents/skills', ['changelog', 'lowercase']),
    ).toThrow('Skills not scanned: lowercase');
  });

  it('fails a skill scanned only in part, and keeps its other findings', () => {
    const json = JSON.stringify({
      results: [
        {
          skill_path: '/skills/changelog',
          findings: [finding],
          analyzers_failed: [{ analyzer: 'skill_loader', error: 'bad YAML' }],
        },
      ],
    });
    const findings = readFindings(json, '.agents/skills', ['changelog']);
    expect(findings.map(toLine)).toEqual([
      'HIGH SCAN_INCOMPLETE .agents/skills/changelog',
      'HIGH ACTIVE_SENSITIVE_EXFILTRATION .agents/skills/changelog/SKILL.md:9',
    ]);
    expect(findings.every(failsScan)).toBe(true);
    expect(toLogEntry(findings[0])).toContain('  | bad YAML');
  });

  it('throws when the scanner gave up on a nested skill', () => {
    const json = JSON.stringify({
      summary: {
        skills_skipped: [
          { skill: '/skills/changelog/notes', reason: 'crashed' },
          { skill: '/skills/changelog', reason: 'has a result' },
        ],
      },
      results: [{ skill_path: '/skills/changelog', findings: [finding] }],
    });
    expect(() => readFindings(json, '.agents/skills', ['changelog'])).toThrow(
      /^Skills not scanned: changelog\/notes$/,
    );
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
    expect(failsScan(readOne({ severity }))).toBe(fails);
  });
});

describe('toLine', () => {
  it('names the severity, rule, file and line, and no content of the skill', () => {
    expect(toLine(readOne({}))).toBe(
      'HIGH ACTIVE_SENSITIVE_EXFILTRATION .agents/skills/changelog/SKILL.md:9',
    );
  });

  it('keeps a file name from formatting the pull request body', () => {
    const line = toLine(readOne({ file_path: 'a`\n@owner [x](y).md' }));
    expect(line).toMatch(/^HIGH \w+ [\w./!?:-]+$/);
  });
});

describe('toLogEntry', () => {
  it('quotes each line of the skill, so none is a workflow command', () => {
    const entry = toLogEntry(
      readOne({ snippet: 'a\r::add-mask::x\n::error::y\nb ##[add-mask]z' }),
    );
    expect(entry.split(/[\r\n]/).slice(1)).toEqual([
      '  | Sends data out',
      '  | a',
      '  | ::add-mask::x',
      '  | ::error::y',
      '  | b ## [add-mask]z',
    ]);
  });

  it('drops the characters that hide text in a terminal', () => {
    const entry = toLogEntry(readOne({ snippet: 'a\u001b[2Kb\u202ec' }));
    expect(entry).toContain('  | a [2Kb c');
  });
});
