// Whether a PR's checks pass, as docs/guides/issue-tracker-guide.md#when-a-prs-checks-pass
// defines it: the check runs and commit statuses of its head commit.

export type RequiredCheck = { context: string; integration_id?: number | null };
export type CheckRun = {
  id: number;
  name: string;
  app_id: number | null;
  status: string;
  conclusion: string | null;
};
export type CommitStatus = { context: string; state: string };

export type ChecksResult = {
  result: 'pass' | 'fail';
  // One line per check that doesn't pass: its name and why.
  failing: string[];
};

const PASSING_CONCLUSIONS = ['success', 'neutral', 'skipped'];

export function evaluateChecks(input: {
  required: RequiredCheck[];
  checkRuns: CheckRun[];
  statuses: CommitStatus[];
}): ChecksResult {
  const failing: string[] = [];

  for (const { context, integration_id } of input.required) {
    const present =
      integration_id == null
        ? input.checkRuns.some((run) => run.name === context) ||
          input.statuses.some((status) => status.context === context)
        : input.checkRuns.some(
            (run) => run.name === context && run.app_id === integration_id,
          );
    if (!present) failing.push(`${context}: required, missing`);
  }

  // A `cancelled` or failed run stays listed after a newer one replaces it, so
  // only the newest run of each name and app counts.
  const newest = new Map<string, CheckRun>();
  for (const run of input.checkRuns) {
    const key = `${run.app_id}/${run.name}`;
    const known = newest.get(key);
    if (!known || run.id > known.id) newest.set(key, run);
  }
  for (const run of newest.values()) {
    if (run.status !== 'completed') {
      failing.push(`${run.name}: ${run.status}`);
    } else if (!PASSING_CONCLUSIONS.includes(run.conclusion ?? '')) {
      failing.push(`${run.name}: ${run.conclusion}`);
    }
  }

  for (const status of input.statuses) {
    if (status.state !== 'success') {
      failing.push(`${status.context}: ${status.state}`);
    }
  }

  return { result: failing.length === 0 ? 'pass' : 'fail', failing };
}
