// `npm run pr:checks -- <pr number>` prints `pass` or `fail` for the checks of
// the PR's head commit, with a line for each check that doesn't pass, and exits
// 0 on `pass` and 1 on `fail`. A check that is still running or not yet there
// counts as `fail`, with its state on its line. With `--wait` it reads until the
// checks finish (docs/guides/issue-tracker-guide.md#when-a-prs-checks-pass).
import { ghApi, ghJsonLines, REPO, runCli } from './gh.ts';
import {
  type CheckRun,
  type CommitStatus,
  evaluateChecks,
  type RequiredCheck,
} from './prChecks.ts';
import { type Reading, waitForChecks } from './waitForChecks.ts';

const EXIT_CODES = { pass: 0, fail: 1, timeout: 3 };

const [prArg, ...options] = process.argv.slice(2);
const wait = options.length === 1 && options[0] === '--wait';
const pr = Number(prArg);
if (!Number.isInteger(pr) || (options.length > 0 && !wait)) {
  console.error('Usage: npm run pr:checks -- <pr number> [--wait]');
  process.exit(2);
}

function readPr(): { head: string; state: Reading['state'] } {
  const args = [
    `repos/${REPO}/pulls/${pr}`,
    '--jq',
    '{head: .head.sha, state: (if .merged then "merged" else .state end)}',
  ];
  // `gh` writes a hint to stderr on a pull request read, which a wait would
  // repeat on every read.
  return JSON.parse(ghApi(args, undefined, wait));
}

// The head is read again after the checks, so checks read while it moved are
// dropped.
function readChecks(required: RequiredCheck[]): Reading {
  const { head } = readPr();
  const checkRuns = ghJsonLines<CheckRun>([
    '--paginate',
    `repos/${REPO}/commits/${head}/check-runs`,
    '--jq',
    '.check_runs[] | {id, name, app_id: .app.id, status, conclusion}',
  ]);
  const statuses = ghJsonLines<CommitStatus>([
    '--paginate',
    `repos/${REPO}/commits/${head}/status`,
    '--jq',
    '.statuses[] | {context, state}',
  ]);
  const after = readPr();
  return {
    state: after.state,
    checks:
      after.head === head
        ? evaluateChecks({ required, checkRuns, statuses })
        : undefined,
  };
}

function report(result: keyof typeof EXIT_CODES, lines: string[]): never {
  console.log(result);
  for (const line of lines) console.log(`- ${line}`);
  process.exit(EXIT_CODES[result]);
}

runCli(() => {
  const required = ghJsonLines<RequiredCheck>([
    `repos/${REPO}/rules/branches/main`,
    '--jq',
    '.[] | select(.type == "required_status_checks") | .parameters.required_status_checks[] | {context, integration_id}',
  ]);

  if (wait) {
    const { ended, result, lines } = waitForChecks({
      read: () => readChecks(required),
      now: Date.now,
      sleep: (ms) => {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
      },
    });
    if (ended) console.log(`PR #${pr} is ${ended}.`);
    report(result, lines);
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const { checks } = readChecks(required);
    if (checks) report(checks.result, checks.failing);
  }
  console.error(`The head of PR #${pr} kept moving; run it again.`);
  process.exit(1);
});
