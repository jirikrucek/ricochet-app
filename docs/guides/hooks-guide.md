# Hooks Guide

The repository's hooks: commands a tool runs on its own at a set moment, so a rule holds without anyone remembering it.

| Hook | Runs | Config | Does |
| --- | --- | --- | --- |
| Ask before a test edit | Claude Code and Codex, before a file edit (`PreToolUse`) | `.claude/settings.json`, `.codex/hooks.json` | Stops an edit to a test file that exists on `origin/main` |
| Pre-commit | `git commit` | `.husky/pre-commit`, `.lintstagedrc.json` | Formats and lints the staged files with `lint-staged` |

## Ask before a test edit

`.agents/hooks/askBeforeTestEdit.ts` stops an agent's edit to an existing test, so the agent says first whether the test or the app is wrong: editing a failing test until it passes weakens a check, a material decision ([Plan Deviations](../../AGENTS.md#plan-deviations)). Both agents run the same script; `--agent` picks the answer each one understands.

- **What counts as a test**: a file of the **Test levels and their data** table in the [Testing Standard](../standards/testing-standard.md#test-levels-and-their-data) that exists on `origin/main`. A test the branch creates, and any file that is not a test, pass without a prompt. When git can't tell whether `origin/main` has the file, as without an `origin/main`, the hook treats it as existing.
- **Claude Code** asks the human, showing the hook's reason. A headless run (`claude -p`) has no one to answer, so the edit is refused.
- **Codex** can't ask yet (it fails a hook that answers `ask`), so the hook denies, and its reason tells the agent to get the human's OK in chat. The hook keeps blocking that edit, so the human makes it.
- **A Claude Code cloud session**, such as one `ready-for-agent` starts, sets `CLAUDE_CODE_REMOTE=true` and has no human to answer, so the hook lets the edit through there. Code-owner review of the PR catches a weakened test.
- **When the hook fails**, such as on input it can't read or a git error other than a file outside any repository, it stops the edit too, and its reason says the hook couldn't check it. A usage error exits with code 2, which Claude Code treats as blocking.
- **Node**: the agent runs the script with the `node` on its `PATH`, which needs Node 22.18 or newer to run TypeScript directly. An older Node fails to start it, and Claude Code then lets the edit through, so run agents in the dev container or on a host with a current Node.
- **What it can't catch**, which CI and code-owner review cover:
  1. An edit made through a shell command (`sed`, a heredoc, a script), which no edit hook sees.
  2. An edit through another Claude Code tool than `Edit` and `Write`, such as `NotebookEdit`.
  3. An edit to the hook itself: `.agents/hooks/`, `.claude/settings.json` and `.codex/hooks.json` pass without a prompt, and each agent runs the copy on its branch. Read a change to them in review as a change to the check.

### Codex setup

- **Trust**: Codex runs a project hook only after you trust it. Review and trust it with `/hooks` in the Codex CLI, once per change to the hook.
- **Worktrees**: in a git worktree, Codex reads `.codex/hooks.json` from the main checkout, not from the worktree. A change to that file takes effect in every worktree once the main checkout has it. The hook's command finds the script from the session's folder, so each worktree runs its own copy of the script.

### Change or debug it

The pure logic, with its unit test, is in `.agents/hooks/testEdit.ts`. To see what the hook answers, pipe it a hook input, as the agent would:

```sh
echo '{"cwd":"'"$PWD"'","tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/src/lib/i18n.unit.test.ts"}}' \
  | node .agents/hooks/askBeforeTestEdit.ts --agent claude
```

It prints the JSON answer when it stops the edit, and nothing when it lets it through. For Codex, pass `--agent codex` and an `apply_patch` input: `{"cwd": …, "tool_name": "apply_patch", "tool_input": {"command": "*** Begin Patch\n*** Update File: <path>\n…"}}`.

## Pre-commit

Husky installs the git hook on `npm install` (the `prepare` script). It runs `lint-staged`, which formats and lints only the staged files the patterns in `.lintstagedrc.json` match. A new folder of TypeScript outside those patterns is committed unformatted and unlinted until you add it. CI runs the full `npm run verify` either way.
