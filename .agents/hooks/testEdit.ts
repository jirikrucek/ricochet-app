import path from 'node:path';

// The core of the ask-before-test-edit hook (docs/guides/hooks-guide.md):
// which files an agent's edit touches, which of them are existing tests, and
// the PreToolUse answer each agent understands. askBeforeTestEdit.ts feeds it
// the hook input and a Repo backed by git.

export type Agent = 'claude' | 'codex';

// The PreToolUse hook input fields this hook reads. Claude Code's Edit and
// Write name one file in tool_input.file_path; Codex's apply_patch carries the
// patch text in tool_input.command, with paths absolute or relative to cwd.
export type HookInput = {
  cwd?: string;
  tool_input?: { file_path?: unknown; command?: unknown };
};

// A file the edit touches, and whether the edit creates it. A created file
// is new, so it never prompts, even when an older file had its name.
export type TouchedFile = { path: string; creates: boolean };

// A file inside a repository: its root, and its path from there with `/`.
export type RepoFile = { root: string; relative: string };

// What the hook asks git: the folder a relative path starts from, where a file
// sits in its repository (undefined outside one), and whether origin/main has
// it.
export type Repo = {
  cwd: string;
  locate(file: string): RepoFile | undefined;
  onMain(file: RepoFile): boolean;
};

const PATCH_HEADER =
  /^\*\*\* (Add|Update|Delete) File: (.+)$|^\*\*\* Move to: (.+)$/;

/** The files a Codex apply_patch patch adds, updates, deletes or moves. */
export function patchFiles(patch: string): TouchedFile[] {
  const files: TouchedFile[] = [];
  for (const line of patch.split(/\r?\n/)) {
    const match = PATCH_HEADER.exec(line.trim());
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

/** The tests on origin/main that the tool call edits, deletes or moves. */
export function existingTests(
  agent: Agent,
  input: HookInput,
  repo: Repo,
): string[] {
  return touchedFiles(agent, input)
    .filter((file) => !file.creates)
    .flatMap((file) => {
      const located = repo.locate(
        path.resolve(input.cwd ?? repo.cwd, file.path),
      );
      return located && isTestFile(located.relative) && repo.onMain(located)
        ? [located.relative]
        : [];
    });
}

const REASON =
  'This edits a test that exists on origin/main. Before changing it, say whether the test or the app is wrong, and why: weakening a check is a material decision (AGENTS.md, Plan Deviations).';

const CODEX_REASON = `${REASON} Codex hooks can't ask, so get the human's OK in chat; the hook keeps blocking it, so the human makes the edit.`;

// Each agent's answer: Claude Code asks the human; Codex parses "ask" but
// doesn't support it yet, and fails the hook run, so it denies.
const ANSWER = {
  claude: { decision: 'ask', reason: REASON },
  codex: { decision: 'deny', reason: CODEX_REASON },
} as const;

const output = (agent: Agent, reason: string) => ({
  hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    permissionDecision: ANSWER[agent].decision,
    permissionDecisionReason: reason,
  },
});

/** The PreToolUse output that stops an edit to the given existing tests. */
export function stopOutput(agent: Agent, tests: string[]) {
  return output(agent, `${ANSWER[agent].reason} Tests: ${tests.join(', ')}.`);
}

/**
 * The PreToolUse output when the hook can't read its input: it stops the
 * edit rather than let an unchecked one through.
 */
export function failureOutput(agent: Agent, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return output(
    agent,
    `The ask-before-test-edit hook couldn't check this edit (${message}). Tell the human; see docs/guides/hooks-guide.md.`,
  );
}

/**
 * The hook's output for a tool call, or undefined to let it through. A
 * Claude Code cloud session (`remote`) has no human to answer, so it passes.
 */
export function hookOutput(
  agent: Agent,
  input: HookInput,
  repo: Repo,
  remote: boolean,
) {
  if (remote) return undefined;
  const tests = existingTests(agent, input, repo);
  return tests.length > 0 ? stopOutput(agent, tests) : undefined;
}
