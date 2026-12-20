import { describe, expect, it } from 'vitest';

import {
  failureOutput,
  hookOutput,
  isTestFile,
  patchFiles,
  type Repo,
  stopOutput,
  touchedFiles,
} from './testEdit.ts';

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

  it('reads an indented header', () => {
    expect(patchFiles('  *** Update File: src/a.unit.test.ts  ')).toEqual([
      { path: 'src/a.unit.test.ts', creates: false },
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

// A repository at /repo whose origin/main has the files in `onMain`.
function fakeRepo(onMain: string[]): Repo {
  return {
    cwd: '/repo',
    locate: (file) =>
      file.startsWith('/repo/')
        ? { root: '/repo', relative: file.slice('/repo/'.length) }
        : undefined,
    onMain: ({ relative }) => onMain.includes(relative),
  };
}

const edit = (file_path: string) => ({ tool_input: { file_path } });

describe('hookOutput', () => {
  const repo = fakeRepo(['src/a.unit.test.ts', 'src/a.ts']);

  it('stops an edit to a test on origin/main', () => {
    expect(
      hookOutput('claude', edit('/repo/src/a.unit.test.ts'), repo, false),
    ).toEqual(stopOutput('claude', ['src/a.unit.test.ts']));
  });

  it('resolves a Codex path against the input cwd, then the repo cwd', () => {
    const patch = '*** Update File: a.unit.test.ts';

    expect(
      hookOutput(
        'codex',
        { cwd: '/repo/src', tool_input: { command: patch } },
        repo,
        false,
      ),
    ).toEqual(stopOutput('codex', ['src/a.unit.test.ts']));
    expect(
      hookOutput(
        'codex',
        { tool_input: { command: `*** Update File: src/a.unit.test.ts` } },
        repo,
        false,
      ),
    ).toEqual(stopOutput('codex', ['src/a.unit.test.ts']));
  });

  it.each([
    ['claude', 'a test the branch creates', edit('/repo/src/b.unit.test.ts')],
    ['claude', 'a file that is not a test', edit('/repo/src/a.ts')],
    ['claude', 'a file outside the repository', edit('/elsewhere/a.unit.test.ts')],
    [
      'codex',
      'a patch that adds a test whose name origin/main has',
      { tool_input: { command: '*** Add File: /repo/src/a.unit.test.ts' } },
    ],
  ] as const)('%s lets through %s', (agent, _, input) => {
    expect(hookOutput(agent, input, repo, false)).toBeUndefined();
  });

  it('lets everything through in a cloud session', () => {
    expect(
      hookOutput('claude', edit('/repo/src/a.unit.test.ts'), repo, true),
    ).toBeUndefined();
  });
});

describe('failureOutput', () => {
  it('stops the edit and names the error', () => {
    const output = failureOutput('claude', new SyntaxError('Unexpected end'));

    expect(output.hookSpecificOutput.permissionDecision).toBe('ask');
    expect(output.hookSpecificOutput.permissionDecisionReason).toContain(
      "couldn't check this edit (Unexpected end)",
    );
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
