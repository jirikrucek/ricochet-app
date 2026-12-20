import { execFileSync } from 'node:child_process';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

// Runs the script as Claude Code does, with the `node` on the PATH, so a
// syntax Node's type stripping rejects fails here: Claude Code lets the
// command through when the hook can't start.
const script = path.join(import.meta.dirname, 'blockMergeAndDiscard.ts');
const run = (command: string) =>
  execFileSync('node', [script], {
    input: JSON.stringify({ cwd: import.meta.dirname, tool_input: { command } }),
    encoding: 'utf8',
  });

describe('blockMergeAndDiscard.ts', () => {
  it('prints a denial for a command that discards work', () => {
    expect(
      JSON.parse(run('git reset --hard')).hookSpecificOutput.permissionDecision,
    ).toBe('deny');
  });

  it('prints nothing for a command it lets through', () => {
    expect(run('git status')).toBe('');
  });
});
