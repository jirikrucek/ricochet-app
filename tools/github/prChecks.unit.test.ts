import { describe, expect, it } from 'vitest';

import { type CheckRun, evaluateChecks } from './prChecks.ts';

const run = (overrides: Partial<CheckRun>): CheckRun => ({
  id: 1,
  name: 'verify',
  app_id: 15368,
  status: 'completed',
  conclusion: 'success',
  ...overrides,
});

const required = [{ context: 'verify', integration_id: 15368 }];

describe('evaluateChecks', () => {
  it('passes when every required check is there and every check succeeded', () => {
    expect(
      evaluateChecks({
        required,
        checkRuns: [
          run({}),
          run({ id: 2, name: 'lint', conclusion: 'skipped' }),
        ],
        statuses: [{ context: 'Vercel', state: 'success' }],
      }),
    ).toEqual({ result: 'pass', failing: [], failed: [] });
  });

  it('counts a neutral conclusion as passing', () => {
    expect(
      evaluateChecks({
        required: [],
        checkRuns: [run({ conclusion: 'neutral' })],
        statuses: [],
      }).result,
    ).toBe('pass');
  });

  it('fails with the name of a check run that failed', () => {
    expect(
      evaluateChecks({
        required,
        checkRuns: [run({ conclusion: 'failure' })],
        statuses: [],
      }),
    ).toEqual({
      result: 'fail',
      failing: ['verify: failure'],
      failed: ['verify: failure'],
    });
  });

  it('counts only a finished check as failed, not an unfinished or missing one', () => {
    expect(
      evaluateChecks({
        required,
        checkRuns: [
          run({ id: 2, name: 'e2e', status: 'queued', conclusion: null }),
          run({ id: 3, name: 'lint', conclusion: 'failure' }),
        ],
        statuses: [
          { context: 'Vercel', state: 'pending' },
          { context: 'Scan', state: 'error' },
        ],
      }),
    ).toEqual({
      result: 'fail',
      failing: [
        'verify: required, missing',
        'e2e: queued',
        'lint: failure',
        'Vercel: pending',
        'Scan: error',
      ],
      failed: ['lint: failure', 'Scan: error'],
    });
  });

  it('fails while a check run is unfinished', () => {
    expect(
      evaluateChecks({
        required,
        checkRuns: [run({ status: 'in_progress', conclusion: null })],
        statuses: [],
      }).failing,
    ).toEqual(['verify: in_progress']);
  });

  it('judges only the newest run of a name and app, so a rerun replaces a cancelled one', () => {
    expect(
      evaluateChecks({
        required,
        checkRuns: [run({ id: 9 }), run({ id: 3, conclusion: 'cancelled' })],
        statuses: [],
      }).result,
    ).toBe('pass');
    expect(
      evaluateChecks({
        required,
        checkRuns: [run({ id: 3 }), run({ id: 9, conclusion: 'cancelled' })],
        statuses: [],
      }).failing,
    ).toEqual(['verify: cancelled']);
  });

  it('fails a required check run that is missing, or comes from another app', () => {
    expect(
      evaluateChecks({ required, checkRuns: [], statuses: [] }).failing,
    ).toEqual(['verify: required, missing']);
    expect(
      evaluateChecks({
        required,
        checkRuns: [run({ app_id: 1 })],
        statuses: [],
      }).failing,
    ).toEqual(['verify: required, missing']);
  });

  it('accepts a commit status for a required check that names no app', () => {
    const result = evaluateChecks({
      required: [{ context: 'Vercel' }],
      checkRuns: [],
      statuses: [{ context: 'Vercel', state: 'success' }],
    });

    expect(result.result).toBe('pass');
  });

  it('fails with the context of a commit status that is not success', () => {
    expect(
      evaluateChecks({
        required: [],
        checkRuns: [],
        statuses: [{ context: 'Vercel', state: 'pending' }],
      }).failing,
    ).toEqual(['Vercel: pending']);
  });
});
