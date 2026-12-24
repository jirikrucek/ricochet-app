import { describe, expect, it } from 'vitest';

import {
  type Reading,
  WAIT_INTERVAL_MS,
  WAIT_LIMIT_MS,
  waitForChecks,
} from './waitForChecks.ts';

const passed: Reading = {
  state: 'open',
  checks: { result: 'pass', failing: [], failed: [] },
};
const running: Reading = {
  state: 'open',
  checks: { result: 'fail', failing: ['e2e: in_progress'], failed: [] },
};
const oneFailed: Reading = {
  state: 'open',
  checks: {
    result: 'fail',
    failing: ['e2e: in_progress', 'lint: failure'],
    failed: ['lint: failure'],
  },
};
const headMoved: Reading = { state: 'open', checks: undefined };

// Waits over the readings in turn, repeating the last one, on a clock that only
// sleeping moves.
function wait(...readings: Reading[]) {
  let time = 0;
  let reads = 0;
  const outcome = waitForChecks({
    read: () => readings[Math.min(reads++, readings.length - 1)]!,
    now: () => time,
    sleep: (ms) => {
      time += ms;
    },
  });
  return { outcome, reads, time };
}

describe('waitForChecks', () => {
  it('keeps reading while checks are unfinished, then passes', () => {
    expect(wait(running, running, passed)).toEqual({
      outcome: { result: 'pass', lines: [] },
      reads: 3,
      time: 2 * WAIT_INTERVAL_MS,
    });
  });

  it('fails as soon as a finished check failed, naming only that one', () => {
    expect(wait(running, oneFailed, passed)).toMatchObject({
      outcome: { result: 'fail', lines: ['lint: failure'] },
      reads: 2,
    });
  });

  it.each(['merged', 'closed'] as const)(
    'ends with the last result once the PR is %s',
    (state) => {
      expect(wait(running, { ...running, state })).toMatchObject({
        outcome: {
          ended: state,
          result: 'fail',
          lines: ['e2e: in_progress'],
        },
        reads: 2,
      });
      expect(wait({ ...passed, state }).outcome).toEqual({
        ended: state,
        result: 'pass',
        lines: [],
      });
    },
  );

  it('reads again when the head moved during a read', () => {
    expect(wait(headMoved, passed)).toMatchObject({
      outcome: { result: 'pass' },
      reads: 2,
    });
  });

  it('times out at its limit with the checks still open', () => {
    expect(wait(running, headMoved)).toMatchObject({
      outcome: { result: 'timeout', lines: ['e2e: in_progress'] },
      time: WAIT_LIMIT_MS,
    });
  });
});
