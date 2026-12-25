import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  BRIEF_SKILL,
  briefOf,
  buildPrompt,
  LENS,
  LENS_TABLE_SKILL,
  lensSkill,
} from './prompt';

const root = path.resolve(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

describe('briefOf', () => {
  it('takes the brief from the line that holds it', () => {
    const skill = [
      '- The lens skill to invoke by name.',
      '- The brief: "Report findings only. Per finding: "file" and line."',
      '',
      '### 3. Aggregate',
    ].join('\n');

    expect(briefOf(skill)).toBe(
      'Report findings only. Per finding: "file" and line.',
    );
  });

  it('fails on a skill without the brief', () => {
    expect(() => briefOf('- The focus, when one is supplied.')).toThrow(
      `${BRIEF_SKILL} has no line`,
    );
  });

  it("reads the brief of this repository's skill", () => {
    expect(briefOf(read(BRIEF_SKILL))).toContain('Report findings only');
  });
});

describe('lensSkill', () => {
  const table = [
    '| Lens | Skill | Tier |',
    '| --- | --- | --- |',
    '| Quality | `review-code` | `standard` |',
    '| Security | `harden-code` | `session` |',
  ].join('\n');

  it("takes the skill from the lens's row", () => {
    expect(lensSkill(table, 'Quality')).toBe('review-code');
    expect(lensSkill(table, 'Security')).toBe('harden-code');
  });

  it('fails on a lens the table does not have', () => {
    expect(() => lensSkill(table, 'Launch')).toThrow(
      `${LENS_TABLE_SKILL} has no lens table row for the Launch lens.`,
    );
  });

  it("reads the eval's lens from this repository's lens table", () => {
    expect(lensSkill(read(LENS_TABLE_SKILL), LENS)).toBe(
      'code-review-and-quality',
    );
  });
});

describe('buildPrompt', () => {
  const prompt = buildPrompt({
    brief: 'Report findings only.',
    skill: 'review-code',
    base: 'abc1234',
    commits: 'def5678 feat: count the pages',
  });

  it('carries the diff command, the new files and the commits, each in its own block', () => {
    expect(prompt).toContain('```bash\ngit diff abc1234\n```');
    expect(prompt).toContain('```text\n(none)\n```');
    expect(prompt).toContain('```text\ndef5678 feat: count the pages\n```');
  });

  it('names the lens skill to invoke, and carries the brief word for word', () => {
    expect(prompt).toContain('Invoke the skill `review-code`');
    expect(prompt).toContain('\n\nReport findings only.\n\n');
  });

  it('ends by asking for the findings block the grader reads', () => {
    expect(prompt).toContain('End your report with one fenced `json` block');
    expect(prompt.endsWith('ends with `{"findings": []}`.')).toBe(true);
  });
});
