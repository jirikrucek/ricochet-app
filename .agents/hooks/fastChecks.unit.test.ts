import { describe, expect, it } from 'vitest';

import {
  failureReport,
  hasCommitsNotOnMain,
  shouldRun,
} from './fastChecks.ts';

describe('shouldRun', () => {
  it('runs when the working tree has changes', () => {
    expect(shouldRun({}, ' M src/a.ts\n', false)).toBe(true);
    expect(
      shouldRun({ stop_hook_active: false }, '?? src/b.ts\n', false),
    ).toBe(true);
  });

  it('runs for a clean working tree with commits that are not on main', () => {
    expect(shouldRun({}, '', true)).toBe(true);
  });

  it('runs nothing for a clean working tree with no commits of its own', () => {
    expect(shouldRun({}, '', false)).toBe(false);
    expect(shouldRun({}, '\n', false)).toBe(false);
  });

  it('runs nothing when the hook already asked the agent to continue', () => {
    expect(
      shouldRun({ stop_hook_active: true }, ' M src/a.ts\n', true),
    ).toBe(false);
  });
});

describe('hasCommitsNotOnMain', () => {
  it('says yes when git lists a commit', () => {
    expect(hasCommitsNotOnMain(() => '8e998cb\n')).toBe(true);
  });

  it('says no when git lists none', () => {
    expect(hasCommitsNotOnMain(() => '')).toBe(false);
  });

  it("says yes when git can't tell, as without an origin/main", () => {
    expect(
      hasCommitsNotOnMain(() => {
        throw new Error("fatal: ambiguous argument 'origin/main..HEAD'");
      }),
    ).toBe(true);
  });
});

describe('failureReport', () => {
  it('says nothing when every check passed', () => {
    expect(
      failureReport([
        { name: 'typecheck', ok: true, output: '' },
        { name: 'lint', ok: true, output: 'warnings' },
      ]),
    ).toBeUndefined();
  });

  it('names each failed check with its output, and leaves out the passed ones', () => {
    const report = failureReport([
      { name: 'typecheck', ok: true, output: 'fine' },
      { name: 'lint', ok: false, output: 'src/a.ts: no-unused-vars\n' },
      { name: 'test:unit', ok: false, output: 'FAIL a.unit.test.ts' },
    ]);

    expect(report).toContain('`npm run lint` failed:\nsrc/a.ts: no-unused-vars');
    expect(report).toContain('`npm run test:unit` failed:\nFAIL a.unit.test.ts');
    expect(report).not.toContain('typecheck');
  });

  it('keeps the start and the end of a long output', () => {
    const output = `first line\n${'x'.repeat(20_000)}\nlast line`;
    const report = failureReport([{ name: 'lint', ok: false, output }]) ?? '';

    expect(report).toContain('first line');
    expect(report).toContain('last line');
    expect(report).toMatch(/\[… \d+ characters cut …\]/);
    expect(report.length).toBeLessThan(9000);
  });
});
