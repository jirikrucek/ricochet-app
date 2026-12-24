// `npm run checklist:tick -- <issue> <step> [note]` ticks one numbered line of
// the issue's newest workflow checklist and appends the note, and
// `npm run checklist:tick -- <issue> <step> --untick` unticks it
// (docs/guides/issue-tracker-guide.md#workflow-checklist). Ticking the
// Implement step needs a verify pass recorded in this checkout.
import { parseArgs } from 'node:util';

import { findRepoRoot } from '../../checks/repoRoot.ts';
import { verifyRecordProblem } from '../../checks/verifyRecord.ts';
import { ghApi, ghJsonLines, REPO, runCli } from './gh.ts';
import {
  type IssueComment,
  newestChecklist,
  requireVerifyPass,
  setChecklistLine,
} from './workflowChecklist.ts';

const USAGE =
  'Usage: npm run checklist:tick -- <issue number> <step number> [note] [--untick]';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { untick: { type: 'boolean', default: false } },
});
const [issueArg, stepArg, note, ...extra] = positionals;
const issue = Number(issueArg);
const step = Number(stepArg);
if (
  !Number.isInteger(issue) ||
  !Number.isInteger(step) ||
  extra.length > 0 ||
  (values.untick && note !== undefined)
) {
  console.error(USAGE);
  process.exit(2);
}

runCli(() => {
  // Before the first `gh` call, so a refusal changes nothing on GitHub.
  requireVerifyPass(step, !values.untick, () =>
    verifyRecordProblem(findRepoRoot(import.meta.dirname)),
  );
  const comments = ghJsonLines<IssueComment>([
    '--paginate',
    `repos/${REPO}/issues/${issue}/comments`,
    '--jq',
    '.[] | {id, author_association, body}',
  ]);
  const checklist = newestChecklist(comments);
  const body = setChecklistLine(checklist.body, step, {
    checked: !values.untick,
    note,
  });

  if (body === checklist.body) {
    console.log(`Step ${step} already reads as asked; nothing to change.`);
  } else {
    // The body goes in on stdin as a JSON field, so no shell or temporary file
    // touches it.
    ghApi(
      [
        '-X',
        'PATCH',
        `repos/${REPO}/issues/comments/${checklist.id}`,
        '--input',
        '-',
      ],
      JSON.stringify({ body }),
    );
    console.log(
      `${values.untick ? 'Unticked' : 'Ticked'} step ${step} of the workflow checklist on #${issue}.`,
    );
  }
});
