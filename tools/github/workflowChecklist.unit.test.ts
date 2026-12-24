import { describe, expect, it, vi } from 'vitest';

import {
  newestChecklist,
  requireVerifyPass,
  setChecklistLine,
} from './workflowChecklist.ts';

const checklist = [
  '## Workflow checklist',
  '',
  '- [x] 1. **Issue**: type `chore`',
  '- [x] 2. **Branch**: [branch](https://example.com/b)',
  '- [ ] 5. **Implement**',
  '- [ ] 8. **Pull request**',
  '',
  'Retrospective: not needed, nothing went wrong',
  '',
  'Generated with Claude Code',
  '<!-- claude-code-session -->',
].join('\n');

function changedLines(before: string, after: string): string[] {
  const old = before.split('\n');
  return after.split('\n').filter((line, index) => line !== old[index]);
}

describe('setChecklistLine', () => {
  it('ticks the line of the step with the note and leaves every other line as it was', () => {
    const body = setChecklistLine(checklist, 5, {
      checked: true,
      note: '0 CRITICAL, [report](https://example.com/r)',
    });

    expect(changedLines(checklist, body)).toEqual([
      '- [x] 5. **Implement**: 0 CRITICAL, [report](https://example.com/r)',
    ]);
    expect(body.split('\n')).toHaveLength(checklist.split('\n').length);
  });

  it('ticks a line without a note', () => {
    expect(
      changedLines(
        checklist,
        setChecklistLine(checklist, 8, { checked: true }),
      ),
    ).toEqual(['- [x] 8. **Pull request**']);
  });

  it('replaces the note of a line that already has one', () => {
    const body = setChecklistLine(checklist, 2, {
      checked: true,
      note: 'new note',
    });

    expect(changedLines(checklist, body)).toEqual([
      '- [x] 2. **Branch**: new note',
    ]);
  });

  it('unticks a line and drops its note', () => {
    expect(
      changedLines(
        checklist,
        setChecklistLine(checklist, 2, { checked: false }),
      ),
    ).toEqual(['- [ ] 2. **Branch**']);
  });

  it('matches the step number whole, so step 1 never ticks step 11', () => {
    const withEleven = `${checklist}\n- [ ] 11. **Merge**`;

    const body = setChecklistLine(withEleven, 1, { checked: true });

    expect(body).toContain('- [ ] 11. **Merge**');
  });

  it('throws for a step the checklist has no line for, instead of returning it unchanged', () => {
    expect(() => setChecklistLine(checklist, 7, { checked: true })).toThrow(
      'no line for step 7',
    );
  });

  it('throws for a step the checklist has twice', () => {
    expect(() =>
      setChecklistLine(`${checklist}\n- [ ] 5. **Implement**`, 5, {
        checked: true,
      }),
    ).toThrow('2 lines for step 5');
  });
});

describe('newestChecklist', () => {
  const comment = (id: number, association: string, body: string) => ({
    id,
    author_association: association,
    body,
  });

  it('takes the last checklist a trusted author posted', () => {
    const comments = [
      comment(1, 'OWNER', '## Workflow checklist\nold'),
      comment(2, 'COLLABORATOR', '## Workflow checklist\nnew'),
      comment(3, 'OWNER', 'a later comment'),
      comment(4, 'NONE', '## Workflow checklist\nimpostor'),
    ];

    expect(newestChecklist(comments).id).toBe(2);
  });

  it('throws when no trusted checklist is there', () => {
    expect(() =>
      newestChecklist([comment(4, 'CONTRIBUTOR', '## Workflow checklist\nx')]),
    ).toThrow('No workflow checklist');
  });
});

describe('requireVerifyPass', () => {
  it('throws with the reason when the Implement step has no verify pass', () => {
    expect(() => requireVerifyPass(5, true, () => 'the run failed')).toThrow(
      'Step 5 not ticked: the run failed.',
    );
  });

  it('lets the Implement step be ticked after a verify pass', () => {
    expect(() => requireVerifyPass(5, true, () => undefined)).not.toThrow();
  });

  it.each([
    ['ticking another step', 6, true],
    ['unticking the Implement step', 5, false],
  ])('needs no verify record when %s', (_, step, checked) => {
    const verifyProblem = vi.fn(() => 'no record');

    requireVerifyPass(step, checked, verifyProblem);

    expect(verifyProblem).not.toHaveBeenCalled();
  });
});
