// The workflow checklist comment of an issue, and the edit that ticks or
// unticks one of its lines (docs/guides/issue-tracker-guide.md#workflow-checklist).

export type IssueComment = {
  id: number;
  author_association: string;
  body: string;
};

const CHECKLIST_HEADING = '## Workflow checklist';

// Its done-when includes a passing `npm run verify` (AGENTS.md).
const IMPLEMENT_STEP = 5;

// Throws when the edit ticks the Implement step and `verifyProblem` finds no
// verify pass. It is not called for any other edit.
export function requireVerifyPass(
  step: number,
  checked: boolean,
  verifyProblem: () => string | undefined,
): void {
  if (step !== IMPLEMENT_STEP || !checked) return;
  const problem = verifyProblem();
  if (problem) {
    throw new Error(
      `Step ${step} not ticked: ${problem}. Commit, run \`npm run verify\` in this checkout until it passes, then tick the step.`,
    );
  }
}

// A step line: `- [ ] 7. **Verify**` or `- [x] 7. **Verify**: 0 CRITICAL, [report](url)`.
const STEP_LINE = /^- \[( |x)\] (\d+)\. (\*\*[^*]+\*\*)(.*)$/;

// The newest checklist is the last one a trusted author posted: anyone can post
// a comment that looks like the checklist, and a session that starts the
// checklist again posts a new one.
export function newestChecklist(comments: IssueComment[]): IssueComment {
  const checklists = comments.filter(
    (comment) =>
      (comment.author_association === 'OWNER' ||
        comment.author_association === 'COLLABORATOR') &&
      comment.body.startsWith(CHECKLIST_HEADING),
  );
  const newest = checklists.at(-1);
  if (!newest) {
    throw new Error(
      'No workflow checklist from the owner or a collaborator is on the issue.',
    );
  }
  return newest;
}

// Ticking sets the line to `- [x] N. **Step**`, followed by `: <note>` when
// there is one. Unticking sets it to `- [ ] N. **Step**`, dropping the note.
// Nothing else in the body changes. A missing or repeated step throws instead
// of leaving the body as it was, so a wrong number never passes unnoticed.
export function setChecklistLine(
  body: string,
  step: number,
  edit: { checked: boolean; note?: string },
): string {
  const lines = body.split('\n');
  const matches = lines.flatMap((line, index) => {
    const match = STEP_LINE.exec(line);
    return match && Number(match[2]) === step
      ? [{ index, name: match[3] }]
      : [];
  });
  if (matches.length !== 1) {
    throw new Error(
      matches.length === 0
        ? `The workflow checklist has no line for step ${step}.`
        : `The workflow checklist has ${matches.length} lines for step ${step}.`,
    );
  }
  const [{ index, name }] = matches;
  const mark = edit.checked ? 'x' : ' ';
  const note = edit.checked && edit.note ? `: ${edit.note}` : '';
  lines[index] = `- [${mark}] ${step}. ${name}${note}`;
  return lines.join('\n');
}
