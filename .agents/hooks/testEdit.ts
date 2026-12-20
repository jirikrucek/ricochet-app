// The pure core of the ask-before-test-edit hook (docs/guides/hooks-guide.md):
// which files an agent's edit touches, which of them are tests, and the
// PreToolUse answer each agent understands. askBeforeTestEdit.ts feeds it the
// hook input and asks git which files exist on origin/main.

export type Agent = 'claude' | 'codex';

// The PreToolUse hook input fields this hook reads. Claude Code's Edit and
// Write name one file in tool_input.file_path; Codex's apply_patch carries the
// patch text in tool_input.command, with paths relative to cwd.
export type HookInput = {
  cwd?: string;
  tool_name?: string;
  tool_input?: { file_path?: unknown; command?: unknown };
};

// A file the edit touches, and whether the edit creates it. A created file
// is new, so it never prompts, even when an older file had its name.
export type TouchedFile = { path: string; creates: boolean };

const PATCH_HEADER =
  /^\*\*\* (Add|Update|Delete) File: (.+)$|^\*\*\* Move to: (.+)$/;

/** The files a Codex apply_patch patch adds, updates, deletes or moves. */
export function patchFiles(patch: string): TouchedFile[] {
  const files: TouchedFile[] = [];
  for (const line of patch.split(/\r?\n/)) {
    const match = PATCH_HEADER.exec(line.trimEnd());
    if (!match) continue;
    const [, action, path, moveTarget] = match;
    if (moveTarget) files.push({ path: moveTarget.trim(), creates: true });
    else files.push({ path: path.trim(), creates: action === 'Add' });
  }
  return files;
}

/** The files the tool call touches, as the agent names them. */
export function touchedFiles(agent: Agent, input: HookInput): TouchedFile[] {
  const toolInput = input.tool_input ?? {};
  if (agent === 'claude') {
    const { file_path } = toolInput;
    return typeof file_path === 'string'
      ? [{ path: file_path, creates: false }]
      : [];
  }
  const { command } = toolInput;
  const patch = Array.isArray(command) ? command.join('\n') : command;
  return typeof patch === 'string' ? patchFiles(patch) : [];
}

// The test files of the Test levels and their data table in
// docs/standards/testing-standard.md: unit, integration and E2E.
const TEST_FILE = [
  /\.unit\.test\.tsx?$/,
  /\.integration\.test\.ts$/,
  /^tests\/e2e\/.+\.spec\.ts$/,
];

/** Whether a repository-relative path is a test file. */
export function isTestFile(path: string): boolean {
  return TEST_FILE.some((pattern) => pattern.test(path));
}

const REASON =
  'This edits a test that exists on origin/main. Before changing it, say whether the test or the app is wrong, and why: weakening a check is a material decision (AGENTS.md, Plan Deviations).';

const CODEX_REASON = `${REASON} Codex hooks can't ask, so get the human's OK in chat; the hook keeps blocking it, so the human makes the edit.`;

/** The PreToolUse output that stops an edit to the given existing tests. */
export function stopOutput(agent: Agent, tests: string[]) {
  const reason = `${agent === 'claude' ? REASON : CODEX_REASON} Tests: ${tests.join(', ')}.`;
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      // Codex parses "ask" but doesn't support it yet, and fails the hook run.
      permissionDecision: agent === 'claude' ? 'ask' : 'deny',
      permissionDecisionReason: reason,
    },
  };
}
