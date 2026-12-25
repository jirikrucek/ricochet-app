# Hooks Guide

The repository's hooks: commands a tool runs on its own at a set moment, so a rule holds without anyone remembering it.

| Hook | Runs | Config | Does |
| --- | --- | --- | --- |
| Ask before a test edit | Claude Code and Codex, before a file edit (`PreToolUse`) | `.claude/settings.json`, `.codex/hooks.json` | Stops an edit to a test file that exists on `origin/main` |
| Block merging and discarding | Claude Code and Codex, before a Bash command (`PreToolUse`) | `.claude/settings.json`, `.codex/hooks.json` | Denies a command that merges a PR, discards uncommitted work, or [reaches production data](#keep-out-of-production-data) |
| Run the fast checks | Claude Code and Codex, when a turn ends (`Stop`) | `.claude/settings.json`, `.codex/hooks.json` | Runs `typecheck`, `lint` and `test:unit` when the checkout has [work to check](#run-the-fast-checks), and continues the turn on a failure |
| Pre-commit | `git commit` | `.husky/pre-commit`, `.lintstagedrc.json` | Formats and lints the staged files with `lint-staged`, then runs `docs:check` and `harness:check` |

## Ask before a test edit

`.agents/hooks/askBeforeTestEdit.ts` stops an agent's edit to an existing test, so the agent says first whether the test or the app is wrong: editing a failing test until it passes weakens a check, a material decision ([Plan Deviations](../../AGENTS.md#plan-deviations)). Both agents run the same script; `--agent` picks the answer each one understands.

- **What counts as a test**: a file of the **Test levels and their data** table in the [Testing Standard](../standards/testing-standard.md#test-levels-and-their-data) that exists on `origin/main`. A test the branch creates, and any file that is not a test, pass without a prompt. When git can't tell whether `origin/main` has the file, as without an `origin/main`, the hook treats it as existing.
- **Claude Code** asks the human, showing the hook's reason. A headless run (`claude -p`) has no one to answer, so the edit is refused.
- **Codex** can't ask yet (it fails a hook that answers `ask`), so the hook denies, and its reason tells the agent to get the human's OK in chat. The hook keeps blocking that edit, so the human makes it. Set it up as [Codex setup](harness-guide.md#codex-setup) says.
- **A Claude Code cloud session**, such as one `ready-for-agent` starts, sets `CLAUDE_CODE_REMOTE=true` and has no human to answer, so the hook lets the edit through there. Code-owner review of the PR catches a weakened test.
- **When the hook fails**, such as on input it can't read or a git error other than a file outside any repository, it stops the edit too, and its reason says the hook couldn't check it. A usage error exits with code 2, which Claude Code treats as blocking.
- **Node**: the agent runs the script with the `node` on its `PATH`, which needs Node 22.18 or newer to run TypeScript directly. An older Node fails to start it, and Claude Code then lets the edit through, so run agents in the dev container or on a host with a current Node.
- **What it can't catch**, which CI and code-owner review cover:
  1. An edit made through a shell command (`sed`, a heredoc, a script), which no edit hook sees.
  2. An edit through another Claude Code tool than `Edit` and `Write`, such as `NotebookEdit`.
  3. An edit to the hook itself: `.agents/hooks/`, `.claude/settings.json` and `.codex/hooks.json` pass without a prompt, and each agent runs the copy on its branch. Read a change to them in review as a change to the check.

### Change or debug it

The pure logic, with its unit test, is in `.agents/hooks/testEdit.ts`. To see what the hook answers, pipe it a hook input, as the agent would:

```sh
echo '{"cwd":"'"$PWD"'","tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/src/lib/i18n.unit.test.ts"}}' \
  | node .agents/hooks/askBeforeTestEdit.ts --agent claude
```

It prints the JSON answer when it stops the edit, and nothing when it lets it through. For Codex, pass `--agent codex` and an `apply_patch` input: `{"cwd": …, "tool_name": "apply_patch", "tool_input": {"command": "*** Begin Patch\n*** Update File: <path>\n…"}}`.

## Block merging and discarding

`.agents/hooks/blockMergeAndDiscard.ts` denies a Bash command that merges a pull request or discards uncommitted work, both of which the [Rules](../../AGENTS.md#rules) leave to the human. Claude Code and Codex run the same script. Each agent also has rules that match only the command's text: the `permissions.deny` rules in `.claude/settings.json`, and the `forbidden` prefix rules in `.codex/rules/merge-and-discard.rules`, which match an exact prefix of the command's words. The hook reads the command, so it catches the spellings they miss. Both stay: the rules hold even when the hook can't start. A prefix can't express a word anywhere in the command, nor an exception such as `git restore --staged`, so on Codex the hook alone denies the `gh api` merge calls, `git checkout <ref> -- <path>`, `git restore`, and a git command with global options such as `git -C . reset --hard`.

- **How it reads a command**: it takes `tool_input.command` as text, or as its words, which Codex may send, and quotes them back into one line; a command of any other shape it handles as one it can't read. `.agents/hooks/shellCommands.ts` splits it into its simple commands as Bash would, past quotes, lists, subshells, redirections, comments and heredoc bodies, and reads the commands inside `$(…)`, backticks and `<(…)`, and the script of `sh`, `bash`, `zsh` or `dash` given with `-c` or on stdin (a heredoc or here-string). It skips leading variable assignments and the wrappers `env`, `command`, `exec`, `nohup`, `sudo` and `time`, follows `cd` and `git -C` for paths, and accepts git's global options and abbreviated long options (`--ha` for `--hard`).
- **What it denies**, in `.agents/hooks/mergeAndDiscard.ts`:
  1. `gh pr merge`, with `-R` or `--repo` anywhere before `merge`; `gh auth token`, whose token can merge through the API.
  2. `gh api` or `curl` on the REST endpoint `pulls/<n>/merge`, and `gh api graphql`, with a `mergePullRequest`, `enablePullRequestAutoMerge` or `enqueuePullRequest` mutation in a field or in the file that `-F <field>=@<file>` or `--input` names. GitHub documents no rule for which spellings of the endpoint reach GraphQL, so the hook reads every spelling below as GraphQL: an endpoint whose last segment is `graphql` once it has dropped a `https://<host>` prefix (which ends at `/`, `?` or `#`), a query and a fragment, decoded `%XX` escapes, folded the case, resolved `.` and `..` segments and dropped trailing slashes, so `graphql/`, `GraphQL`, `./graphql`, `%67raphql`, a leading slash and `https://<host>/api/graphql` all count, and so does a REST path that ends in `graphql`, such as `repos/<o>/<r>/contents/src/graphql`.
  3. `git reset --hard`, `--merge` or `--keep`; `git clean` without `-n` or `--dry-run`; `git restore` without `--staged`, or with `--worktree`; `git stash drop` and `git stash clear`; `git checkout` with `-f`, `-p`, `--pathspec-from-file`, `--`, `.`, a glob, or an operand that is an existing file or folder; `git switch -f` and `--discard-changes`; `git worktree remove --force`; `git rm -f`.
- **What it denies by mistake**: `git checkout <branch>` when a file or folder of the branch's name exists, since the hook reads the operand as a path, as git does when no branch matches. Switch with `git switch <branch>`. Also a single-quoted or backslash-escaped `$(…)` or backtick substitution inside a `${…}` expansion, such as `${X:-'$(git clean -f)'}`, which the hook reads as a command.
- **When it can't read the command**, such as an open quote, or the query file of a `gh api graphql` call that it can't read (it reads a field or input file only for an endpoint that item 2 of What it denies counts as GraphQL, a REST path whose last segment is `graphql` included, never for another REST call), it denies the command when it names one of those verbs, and its reason says it couldn't read it. A command without them passes.
- **Everywhere**: it denies in a cloud session too, since one that `ready-for-agent` starts has no human to ask. Its reason tells the agent to leave the action to the human.
- **Node**: as for [the test-edit hook](#ask-before-a-test-edit), the script needs a `node` on the `PATH` that runs TypeScript directly, and Claude Code lets the command through when the hook can't start. Node's type stripping rejects TypeScript-only syntax such as parameter properties; `blockMergeAndDiscard.unit.test.ts` runs the script with `node` to catch it.
- **Codex**: set it up as [Codex setup](harness-guide.md#codex-setup) says.
- **What it can't catch**, which the `main` ruleset's required review and code-owner review cover for merging:
  1. A script or interpreter that merges or discards on its own, such as `python -c`, `node -e`, `npm run`, `eval`, or a file the agent wrote and runs, and text piped into a shell (`echo … | sh`).
  2. A command name or a GraphQL query from a variable or a substitution (`$GIT clean -f`, `gh api graphql -f query="$Q"`), an alias of git or gh, `env -S`, and wrappers other than those above, such as `xargs`, `timeout` or `find -exec`.
  3. A path operand of `git checkout` that doesn't exist on disk, unless it has a glob, and a command after a `cd` into a folder named by a variable or `~`.
  4. An edit to the hook itself, as for [the test-edit hook](#ask-before-a-test-edit).

To see what it answers, pipe it a hook input, as the agent would. It prints the JSON denial, or nothing when it lets the command through:

```sh
echo '{"cwd":"'"$PWD"'","tool_name":"Bash","tool_input":{"command":"git -C . clean -fd"}}' \
  | node .agents/hooks/blockMergeAndDiscard.ts
```

### Keep out of production data

The dev container can mount the hosted production data, which is personal data, at `supabase/data/` (`.devcontainer/devcontainer.json`), and the Preview and Production Supabase projects hold it too ([ADR 0037](../adr/ADR0037-migrations-reach-separate-supabase-projects-through-github-workflows.md)). What an agent reads goes to its model provider, so the same hook, with deny rules beside it, keeps agents from reading either. The steps by hand in the [Deployment Guide](deployment-guide.md#releasing-a-database-change) are left to the human.

- **What it denies**, in `.agents/hooks/productionData.ts`:
  1. A command with a word or a redirection target that names a path in `supabase/data/`, resolved from the folder the command runs in, also after a `=` or a leading `@`, as in `--file=<path>` or `-F body=@<path>`.
  2. A Supabase CLI command, run as `supabase` or through `npx`, `npm exec`, `pnpm`, `yarn` or `bunx`, that reaches a hosted project: `link`, `db push`, `--linked`, and `--remote` unless its value is a database URL whose host is `127.0.0.1` or `localhost`, since a bare `--remote` targets the linked project and `--remote=<ref|branch>` a hosted one. Read-only queries count too: they read the data.
- **The rules beside it**: in `.claude/settings.json`, a `Read(/supabase/data/**)` deny rule, which also refuses the Grep and Glob tools there, and `Bash` deny rules for `supabase db push`, `supabase link`, `--linked` and a bare `--remote`. In Codex, the `keep-out-of-production-data` permissions profile in `.codex/config.toml`, which denies the sandbox any read of `supabase/data/`, and the `forbidden` prefix rules in `.codex/rules/production-data.rules` for `supabase link` and `supabase db push`, with or without `npx`. A text rule can't tell a local `--remote=<url>` from a hosted one, so the hook alone denies `--remote=<value>`.
- **What it denies by mistake**: a command that only spells such a path, such as `grep -n supabase/data docs`; quote a pattern that doesn't, such as `'supabase/dat[a]'`. Also `db push --local`, since every `db push` is denied. The `Bash` deny rules match text anywhere, so they also refuse a commit message that names one of their commands.
- **What it can't catch**. The per-user [agent sandboxes](harness-guide.md#agent-sandboxes) stop the reads of item 1, except by a command that runs outside them:
  1. A path the command doesn't spell as a word: a glob (`cat supabase/dat*`), a variable, a symlink, a path glued to a short option (`-fsupabase/data/x.sql`), or a recursive read from a parent folder (`grep -r x supabase`), and a script or interpreter that opens the file itself.
  2. A hosted project reached another way: `db diff --from` or `--to` naming one, `--db-url` or `psql` with a hosted URL, a local `--remote=<url>` that is a tunnel to one, the CLI's Management API commands (`projects`, `branches`, `secrets`, `functions`, `storage`), and a runner other than those above. The `supabase link` login in the container's home volume makes those work.
  3. On Codex, an [approved command](harness-guide.md#what-the-sandboxes-dont-cover) that gets at the data without reading the denied folder itself, such as through Docker, a session on another sandbox or permissions profile, which every [built-in entry of the permissions menu](harness-guide.md#set-up-the-sandboxes) switches to, and a project you haven't trusted yet ([Codex setup](harness-guide.md#codex-setup)).
  4. A migration in an agent's pull request, whose SQL runs on the Preview project before anyone reviews it, a risk [ADR 0037](../adr/ADR0037-migrations-reach-separate-supabase-projects-through-github-workflows.md) accepts.
  5. An agent that reads neither `.claude/` nor `.codex/`, and an edit to the hook itself, as for [the test-edit hook](#ask-before-a-test-edit).

## Run the fast checks

`.agents/hooks/runFastChecks.ts` runs the fast checks when an agent ends a turn, so a regression from an early edit shows up in that turn, not at `npm run verify` or in CI. `npm run verify` needs Docker and runs the E2E suite, so it is too slow to run after every edit. Both agents run the same script.

- **What it runs**: `npm run typecheck`, `npm run lint` and `npm run test:unit`, one after the other, about 12 s together, and it reports every one that failed. When `src/routeTree.gen.ts` or `src/ui/cnTables.gen.ts` is missing, as in a fresh worktree, it first runs `npm run build`, which writes both, because `typecheck` needs them; a failing build is then the only report.
- **Which checkout it checks**: the one that holds the `cwd` of the hook input. For a session that works in a worktree, see [Worktrees](git-guide.md#worktrees).
- **Which work it checks**: uncommitted changes, and commits that are not on `origin/main`. It runs at every turn while the checkout has either, so on such a branch a turn that only answered a question runs the checks too. When git can't tell whether there are such commits, as without an `origin/main`, the hook runs them.
- **When it runs nothing**: when the checkout has neither, and when the hook input has `stop_hook_active`, which each agent sets once a `Stop` hook has made it continue, so a check that keeps failing can't loop forever.
- **On a failure** the hook exits with code 2 and prints each failed check's output on stderr, each cut to 8000 characters with both ends kept. Claude Code and Codex treat that as a request to continue the turn, with stderr as the prompt.
- **When the hook can't run**, such as on input it can't read or a folder outside any git repository, it exits with code 1, which neither agent treats as blocking, so the turn ends with the error shown.
- **Node**: as for [the test-edit hook](#ask-before-a-test-edit), the script needs a `node` on the `PATH` that runs TypeScript directly.
- **What it trusts**: it runs the working tree's own scripts and configs (`package.json`, `vite.config.ts`, the ESLint config, the tests) with no permission prompt, so an edit to one runs at the end of the turn. In Claude Code it runs outside the [sandbox](harness-guide.md#what-the-sandboxes-dont-cover), so such an edit gets past the sandbox's limits. The same holds for a commit that is not on `origin/main`, whoever wrote it, so review someone else's branch before a session works in its checkout.
- **What it doesn't run**: integration and E2E tests, which need Docker and take minutes. `npm run verify` and CI cover them.
- **Codex**: trust the hook, and expect it to read `.codex/hooks.json` from the main checkout in a worktree, as [Codex setup](harness-guide.md#codex-setup) says.

To see what it answers, pipe it a hook input, as the agent would. It prints nothing and exits 0 when the checks pass or have nothing to run:

```sh
echo '{"cwd":"'"$PWD"'"}' | node .agents/hooks/runFastChecks.ts; echo "exit $?"
```

## Pre-commit

Husky installs the git hook on `npm install` (the `prepare` script). It runs three commands one after the other, and the first that fails stops the commit:

1. `npx lint-staged` formats and lints only the staged files the patterns in `.lintstagedrc.json` match. A new folder of TypeScript outside those patterns is committed unformatted and unlinted until you add it.
2. `npm run docs:check` stops a commit that leaves a doc reference pointing at nothing, a file no type of the [Triage Guide](triage-guide.md#type) covers, or a passage of 12 or more words copied between docs, so a copied sentence stops at commit time, not at Phase 4 of the Definition of Done.
3. `npm run harness:check` stops a commit that breaks the agent setup the [Harness Standard](../standards/harness-standard.md#enforcement) names, such as a vendored skill's hash, a skill's references or name, its `.claude/skills` symlink, or a [Skills Guide](skills-guide.md) row.

`lint-staged` can't run the two checks: it appends the staged file names to each command, and `docs:check` reads its first argument as the repository root. So they run with no file arguments, on the working tree, which can hold unstaged edits the commit doesn't. Each takes under a second. `docs:check` compares the docs with those at the merge base of `HEAD` and `origin/main`, so in a clone with no `origin/main` it stops the commit with the `git fetch origin main` command that fixes it. CI runs the full `npm run verify` either way.
