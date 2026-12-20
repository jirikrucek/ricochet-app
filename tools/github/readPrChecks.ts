// `npm run pr:checks -- <pr number>` prints `pass` or `fail` for the checks of
// the PR's head commit, with a line for each check that doesn't pass, and exits
// 0 on `pass` and 1 on `fail`. A check that is still running or not yet there
// counts as `fail`, with its state on its line, so wait and run it again
// (docs/guides/issue-tracker-guide.md#when-a-prs-checks-pass).
import { ghApi, ghJsonLines, REPO, runCli } from './gh.ts';
import {
  type CheckRun,
  type CommitStatus,
  evaluateChecks,
  type RequiredCheck,
} from './prChecks.ts';

const pr = Number(process.argv[2]);
if (process.argv.length !== 3 || !Number.isInteger(pr)) {
  console.error('Usage: npm run pr:checks -- <pr number>');
  process.exit(2);
}

function readHead(): string {
  return ghApi([`repos/${REPO}/pulls/${pr}`, '--jq', '.head.sha']).trim();
}

runCli(() => {
  const required = ghJsonLines<RequiredCheck>([
    `repos/${REPO}/rules/branches/main`,
    '--jq',
    '.[] | select(.type == "required_status_checks") | .parameters.required_status_checks[] | {context, integration_id}',
  ]);

  // The head is read again after the checks, and a PR whose head moved in
  // between starts over.
  for (let attempt = 0; attempt < 3; attempt++) {
    const head = readHead();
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
    if (readHead() !== head) continue;

    const { result, failing } = evaluateChecks({
      required,
      checkRuns,
      statuses,
    });
    console.log(result);
    for (const line of failing) console.log(`- ${line}`);
    process.exit(result === 'pass' ? 0 : 1);
  }
  console.error(`The head of PR #${pr} kept moving; run it again.`);
  process.exit(1);
});
