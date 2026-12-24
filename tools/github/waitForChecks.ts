// What `npm run pr:checks -- <pr number> --wait` does between its reads, as
// docs/guides/issue-tracker-guide.md#when-a-prs-checks-pass describes it.
import type { ChecksResult } from './prChecks.ts';

export const WAIT_LIMIT_MS = 30 * 60 * 1000;
export const WAIT_INTERVAL_MS = 30 * 1000;

export type Reading = {
  state: 'open' | 'merged' | 'closed';
  // Undefined when the PR's head moved while its checks were read.
  checks: ChecksResult | undefined;
};

export type WaitOutcome = {
  // Set when the wait ended because the PR is no longer open.
  ended?: 'merged' | 'closed';
  result: 'pass' | 'fail' | 'timeout';
  // The lines to print under the result.
  lines: string[];
};

export function waitForChecks(io: {
  read: () => Reading;
  now: () => number;
  sleep: (ms: number) => void;
}): WaitOutcome {
  const deadline = io.now() + WAIT_LIMIT_MS;
  let open: string[] = [];

  for (;;) {
    const { state, checks } = io.read();
    if (checks) {
      const { result, failing, failed } = checks;
      if (state !== 'open') return { ended: state, result, lines: failing };
      if (result === 'pass') return { result, lines: [] };
      if (failed.length > 0) return { result, lines: failed };
      open = failing;
    }
    if (io.now() >= deadline) return { result: 'timeout', lines: open };
    io.sleep(WAIT_INTERVAL_MS);
  }
}
