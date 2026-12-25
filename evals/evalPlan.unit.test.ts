import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { Config } from './adapters';
import type { Case } from './cases';
import { gradeStored, type Plan, runMissing, type RunResult } from './evalPlan';
import { resultLines } from './report';
import { inputsDigest, readRun, runFile, storeRun } from './runs';

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function runsDir() {
  const dir = mkdtempSync(path.join(tmpdir(), 'eval-runs-'));
  tempDirs.push(dir);
  return dir;
}

const sha = (letter: string) => letter.repeat(40);

const planted: Case = {
  id: 'last-page',
  description: 'Counts the pages.',
  base: sha('a'),
  head: sha('b'),
  plant: 'a patch',
  expected: {
    file: 'src/page.ts',
    lines: [2, 4],
    keywords: ['off-by-one'],
    severity: 'important',
  },
};
const clean: Case = {
  id: 'clean-page',
  description: 'Sets the page size.',
  base: sha('c'),
  head: sha('d'),
};

const claude: Config = { harness: 'claude', model: 'sonnet', effort: 'medium' };
const codex: Config = {
  harness: 'codex',
  model: 'gpt-6.2-sol',
  effort: 'medium',
};

const report = (...findings: object[]) =>
  ['The report.', '```json', JSON.stringify({ findings }), '```'].join('\n');

const finding = {
  file: 'src/page.ts',
  line: 3,
  severity: 'important',
  issue: 'An off-by-one drops the last page.',
};

const result = (text: string): RunResult => ({
  harnessVersion: '1.0.0',
  models: ['a-model'],
  tokens: { input: 1000, cachedInput: 400, output: 50 },
  usage: {},
  report: text,
  startedAt: '2026-12-25T12:00:00.000Z',
  durationMs: 1000,
});

function plan(fields: Partial<Plan> = {}): Plan {
  return {
    cases: [planted, clean],
    configs: [claude, codex],
    repeat: 2,
    runsDir: runsDir(),
    inputsOf: ({ base, head, plant }) =>
      inputsDigest(['setup', base, head, plant ?? '']),
    ...fields,
  };
}

/** An agent that finds the planted defect on Claude Code only. */
function agent() {
  const started: string[] = [];
  const run = (evalCase: Case, config: Config) => {
    started.push(`${evalCase.id} ${config.harness}`);
    return Promise.resolve(
      result(config.harness === 'claude' ? report(finding) : report()),
    );
  };
  return { started, run };
}

const quiet = () => undefined;

const table = (onePlan: Plan) =>
  resultLines(
    onePlan.cases.map(({ id }) => id),
    ['claude:sonnet:medium', 'codex:gpt-6.2-sol:medium'],
    gradeStored(onePlan),
  );

describe('runMissing', () => {
  it('runs every case on every config, once per repeat', async () => {
    const { started, run } = agent();

    const outcome = await runMissing(plan(), run, quiet);

    expect(outcome).toEqual({ started: 8, alreadyStored: 0, failures: [] });
    expect(started.slice(0, 4)).toEqual([
      'last-page claude',
      'last-page codex',
      'clean-page claude',
      'clean-page codex',
    ]);
  });

  it('starts no agent the second time, and the pass rates stay the same', async () => {
    const onePlan = plan();
    const first = agent();
    await runMissing(onePlan, first.run, quiet);
    const firstTable = table(onePlan);

    const second = agent();
    const outcome = await runMissing(onePlan, second.run, quiet);

    expect(second.started).toEqual([]);
    expect(outcome).toEqual({ started: 0, alreadyStored: 8, failures: [] });
    expect(table(onePlan)).toEqual(firstTable);
  });

  it('runs only the repeats that a higher repeat count adds', async () => {
    const onePlan = plan({ repeat: 1 });
    await runMissing(onePlan, agent().run, quiet);

    const { started, run } = agent();
    const outcome = await runMissing({ ...onePlan, repeat: 3 }, run, quiet);

    expect(outcome).toMatchObject({ started: 8, alreadyStored: 4 });
    expect(started).toHaveLength(8);
  });

  it('runs a case again once its planted defect changes', async () => {
    const onePlan = plan({ cases: [planted], configs: [claude], repeat: 1 });
    await runMissing(onePlan, agent().run, quiet);

    const { started, run } = agent();
    await runMissing(
      { ...onePlan, cases: [{ ...planted, plant: 'another patch' }] },
      run,
      quiet,
    );

    expect(started).toEqual(['last-page claude']);
  });

  it('reports a run that fails, leaves it unstored and goes on', async () => {
    const onePlan = plan({ configs: [claude], repeat: 1 });
    const run = (evalCase: Case) =>
      evalCase.id === 'last-page'
        ? Promise.reject(new Error('claude exited with 1: Not logged in'))
        : Promise.resolve(result(report()));

    const outcome = await runMissing(onePlan, run, quiet);

    expect(outcome).toEqual({
      started: 2,
      alreadyStored: 0,
      failures: [
        'last-page claude:sonnet:medium #1: claude exited with 1: Not logged in',
      ],
    });
    expect(gradeStored(onePlan).map(({ caseId }) => caseId)).toEqual([
      'clean-page',
    ]);
  });

  it('names each run before it starts', async () => {
    const lines: string[] = [];

    await runMissing(
      plan({ cases: [clean], configs: [codex], repeat: 1 }),
      agent().run,
      (line) => lines.push(line),
    );

    expect(lines).toEqual(['Running clean-page codex:gpt-6.2-sol:medium #1']);
  });
});

describe('gradeStored', () => {
  it('grades each stored run against its case', async () => {
    const onePlan = plan({ repeat: 1 });
    await runMissing(onePlan, agent().run, quiet);

    expect(
      gradeStored(onePlan).map(({ label, pass, reason }) => ({
        label,
        pass,
        reason,
      })),
    ).toEqual([
      {
        label: 'last-page claude:sonnet:medium #1',
        pass: true,
        reason: 'found as important',
      },
      {
        label: 'last-page codex:gpt-6.2-sol:medium #1',
        pass: false,
        reason: 'no finding in src/page.ts',
      },
      {
        label: 'clean-page claude:sonnet:medium #1',
        pass: false,
        reason:
          '1 finding(s) that are not suggestions on a clean diff, the first in src/page.ts',
      },
      {
        label: 'clean-page codex:gpt-6.2-sol:medium #1',
        pass: true,
        reason: 'no critical or important finding',
      },
    ]);
  });

  it('grades the stored runs again when the expected finding changes, with no agent', async () => {
    const onePlan = plan({ cases: [planted], configs: [claude], repeat: 1 });
    await runMissing(onePlan, agent().run, quiet);
    const stricter: Case = {
      ...planted,
      expected: { ...finding, lines: [10, 12], keywords: ['off-by-one'] },
    } as Case;

    const { started, run } = agent();
    const regraded = { ...onePlan, cases: [stricter] };
    await runMissing(regraded, run, quiet);

    expect(started).toEqual([]);
    expect(gradeStored(regraded)[0]).toMatchObject({
      pass: false,
      reason: 'no finding at lines 10-12 of src/page.ts',
    });
  });
});

describe('the stored runs', () => {
  const key = {
    caseId: 'last-page',
    config: claude,
    inputs: 'abc123def456',
    repeat: 1,
  };

  it('stores a run with its report, harness, version, model and tokens', () => {
    const dir = runsDir();
    storeRun(dir, { ...key, ...result('The report.') });

    expect(
      JSON.parse(readFileSync(runFile(dir, key), 'utf8')) as unknown,
    ).toMatchObject({
      caseId: 'last-page',
      config: { harness: 'claude', model: 'sonnet', effort: 'medium' },
      harnessVersion: '1.0.0',
      models: ['a-model'],
      tokens: { input: 1000, cachedInput: 400, output: 50 },
      report: 'The report.',
    });
    expect(readRun(dir, key)?.report).toBe('The report.');
  });

  it('keeps each run under its case, config, inputs and repeat', () => {
    expect(runFile('/runs', key)).toBe(
      '/runs/last-page/claude-sonnet-medium/abc123def456/1.json',
    );
  });

  it('never changes a stored run', () => {
    const dir = runsDir();
    storeRun(dir, { ...key, ...result('The first report.') });

    expect(() =>
      storeRun(dir, { ...key, ...result('Another report.') }),
    ).toThrow('EEXIST');
    expect(readRun(dir, key)?.report).toBe('The first report.');
  });

  it('reads no run where none is stored', () => {
    expect(readRun(runsDir(), key)).toBeUndefined();
  });

  it('gives other inputs another digest', () => {
    expect(inputsDigest(['setup', 'a'])).toMatch(/^[0-9a-f]{12}$/);
    expect(inputsDigest(['setup', 'a'])).toBe(inputsDigest(['setup', 'a']));
    expect(inputsDigest(['setup', 'a'])).not.toBe(inputsDigest(['setup', 'b']));
  });
});
