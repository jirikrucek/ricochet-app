import { describe, expect, it } from 'vitest';

import { isTestFile, patchFiles, stopOutput, touchedFiles } from './testEdit.ts';

describe('patchFiles', () => {
  it('lists the files a Codex patch touches, marking those it creates', () => {
    const patch = [
      '*** Begin Patch',
      '*** Update File: src/a.unit.test.ts',
      '@@',
      '-  expect(a).toBe(1);',
      '*** Add File: src/b.unit.test.ts',
      '+test',
      '*** Delete File: tests/e2e/c.spec.ts',
      '*** Update File: src/d.ts',
      '*** Move to: src/e.ts',
      '*** End Patch',
    ].join('\n');

    expect(patchFiles(patch)).toEqual([
      { path: 'src/a.unit.test.ts', creates: false },
      { path: 'src/b.unit.test.ts', creates: true },
      { path: 'tests/e2e/c.spec.ts', creates: false },
      { path: 'src/d.ts', creates: false },
      { path: 'src/e.ts', creates: true },
    ]);
  });

  it('ignores a header line inside a hunk', () => {
    expect(patchFiles('+*** Update File: src/a.unit.test.ts')).toEqual([]);
  });
});

describe('touchedFiles', () => {
  it("reads Claude Code's file_path", () => {
    expect(
      touchedFiles('claude', {
        tool_name: 'Edit',
        tool_input: { file_path: '/repo/src/a.unit.test.ts' },
      }),
    ).toEqual([{ path: '/repo/src/a.unit.test.ts', creates: false }]);
  });

  it("reads Codex's patch from a string or an argv array", () => {
    const patch = '*** Begin Patch\n*** Update File: src/a.ts\n*** End Patch';
    const expected = [{ path: 'src/a.ts', creates: false }];

    expect(touchedFiles('codex', { tool_input: { command: patch } })).toEqual(
      expected,
    );
    expect(
      touchedFiles('codex', { tool_input: { command: ['apply_patch', patch] } }),
    ).toEqual(expected);
  });

  it('finds nothing in an input without a path or patch', () => {
    expect(touchedFiles('claude', {})).toEqual([]);
    expect(touchedFiles('codex', { tool_input: { command: 1 } })).toEqual([]);
  });
});

describe('isTestFile', () => {
  it.each([
    'src/modules/players/domain/player.unit.test.ts',
    'src/modules/players/ui/PlayerCard.unit.test.tsx',
    'checks/conventions.unit.test.ts',
    '.github/scripts/x.unit.test.ts',
    'src/modules/players/data-access/api/players.integration.test.ts',
    'tests/e2e/players.spec.ts',
    'tests/e2e/internals/build.spec.ts',
  ])('treats %s as a test', (path) => {
    expect(isTestFile(path)).toBe(true);
  });

  it.each([
    'src/modules/players/domain/player.ts',
    'tests/e2e/fixtures.ts',
    'tests/support/localSupabaseEnv.ts',
    'src/x.spec.ts',
  ])('treats %s as not a test', (path) => {
    expect(isTestFile(path)).toBe(false);
  });
});

describe('stopOutput', () => {
  it('asks in Claude Code', () => {
    expect(stopOutput('claude', ['tests/e2e/a.spec.ts'])).toEqual({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: expect.stringContaining(
          'say whether the test or the app is wrong',
        ),
      },
    });
  });

  it("denies in Codex, which can't ask, and names the tests", () => {
    const output = stopOutput('codex', ['a.unit.test.ts', 'b.unit.test.ts']);

    expect(output.hookSpecificOutput.permissionDecision).toBe('deny');
    expect(output.hookSpecificOutput.permissionDecisionReason).toContain(
      "get the human's OK in chat",
    );
    expect(output.hookSpecificOutput.permissionDecisionReason).toContain(
      'Tests: a.unit.test.ts, b.unit.test.ts.',
    );
  });
});
