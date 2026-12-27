import { existsSync, readFileSync } from 'node:fs';

import { hookOutput } from './mergeAndDiscard.ts';

// A PreToolUse hook for the Bash tool of Claude Code and Codex that denies a
// command that merges a pull request or discards uncommitted work, which
// AGENTS.md leaves to the human, that changes the repository's collaborators,
// rulesets or branch protection, that reaches a hosted Supabase project, or
// that uses a Supabase data folder agents may not (docs/guides/hooks-guide.md).
// In Codex it also reads an apply_patch edit, for the data folders alone.
// It denies in a cloud session too, which has no human to ask. Reads the hook
// input on stdin, and prints nothing to let the command through.

const result = hookOutput(readFileSync(0, 'utf8'), process.cwd(), {
  exists: existsSync,
  readFile: (file) => readFileSync(file, 'utf8'),
});
if (result) console.log(JSON.stringify(result));
