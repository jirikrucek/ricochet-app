# Hooks Guide

The repository's hooks: commands a tool runs on its own at a set moment, so a rule holds without anyone remembering it.

| Hook | Runs | Config | Does |
| --- | --- | --- | --- |
| Ask before a test edit | Claude Code and Codex, before a file edit (`PreToolUse`) | `.claude/settings.json`, `.codex/hooks.json` | Stops an edit to a test file that exists on `origin/main` |
| Block merging and discarding | Claude Code and Codex, before a Bash command, and in Codex before a file edit (`PreToolUse`) | `.claude/settings.json`, `.codex/hooks.json` | Denies a command that merges a PR, discards uncommitted work, [changes who can access the repository](#keep-repository-access-with-the-human), [reaches a hosted Supabase project](#keep-out-of-the-hosted-supabase-projects), or [uses a Supabase data folder agents may not](#keep-to-the-supabase-data-folders-agents-may-use); in Codex, also a file edit in such a folder |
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

`.agents/hooks/blockMergeAndDiscard.ts` denies a Bash command that merges a pull request or discards uncommitted work, both of which the [Rules](../../AGENTS.md#rules) leave to the human. Claude Code and Codex run the same script. Each agent also has deny rules, which, apart from the two for T3 Code below, match only the command's text: the `permissions.deny` rules in `.claude/settings.json`, and the `forbidden` prefix rules in `.codex/rules/merge-and-discard.rules`, which match an exact prefix of the command's words. The hook reads the command, so it catches the spellings they miss. Both stay: the rules hold even when the hook can't start. A prefix can't express a word anywhere in the command, nor an exception such as `git restore --staged`, so on Codex the hook alone denies the `gh api` merge calls, `git checkout <ref> -- <path>`, `git restore`, and a git command with global options such as `git -C . reset --hard`.

- **How it reads a command**: for a Bash command, it takes `tool_input.command` as text, or as its words, which Codex may send, and quotes them back into one line; a command of any other shape it handles as one it can't read. `.agents/hooks/shellCommands.ts` splits it into its simple commands as Bash would, past quotes, lists, subshells, redirections, comments and heredoc bodies, and reads the commands inside `$(…)`, backticks and `<(…)`, and the script of `sh`, `bash`, `zsh` or `dash` given with `-c` or on stdin (a heredoc or here-string). It skips leading variable assignments and the wrappers `env`, `command`, `exec`, `nohup`, `sudo` and `time`, follows `cd` and `git -C` for paths, and accepts git's global options and abbreviated long options (`--ha` for `--hard`).
- **What it denies**, in `.agents/hooks/mergeAndDiscard.ts`:
  1. `gh pr merge`, with `-R` or `--repo` anywhere before `merge`; `gh auth token`, whose token can merge through the API.
  2. `gh api` or `curl` on the REST endpoint `pulls/<n>/merge`, and `gh api graphql`, with a `mergePullRequest`, `enablePullRequestAutoMerge` or `enqueuePullRequest` mutation in a field or in the file that `-F <field>=@<file>` or `--input` names. GitHub documents no rule for which spellings of the endpoint reach GraphQL, so the hook reads every spelling below as GraphQL: an endpoint whose last segment is `graphql` once it has dropped a `https://<host>` prefix (which ends at `/`, `?` or `#`), a query and a fragment, decoded `%XX` escapes, folded the case, resolved `.` and `..` segments and dropped trailing slashes, so `graphql/`, `GraphQL`, `./graphql`, `%67raphql`, a leading slash and `https://<host>/api/graphql` all count, and so does a REST path that ends in `graphql`, such as `repos/<o>/<r>/contents/src/graphql`.
  3. `git reset --hard`, `--merge` or `--keep`; `git clean` without `-n` or `--dry-run`; `git restore` without `--staged`, or with `--worktree`; `git stash drop` and `git stash clear`; `git checkout` with `-f`, `-p`, `--pathspec-from-file`, `--`, `.`, a glob, or an operand that is an existing file or folder; `git switch -f` and `--discard-changes`; `git worktree remove --force`; `git rm -f`.
- **What it denies by mistake**: `git checkout <branch>` when a file or folder of the branch's name exists, since the hook reads the operand as a path, as git does when no branch matches. Switch with `git switch <branch>`. Also a single-quoted or backslash-escaped `$(…)` or backtick substitution inside a `${…}` expansion, such as `${X:-'$(git clean -f)'}`, which the hook reads as a command.
- **When it can't read the command**, such as an open quote, or the query file of a `gh api graphql` call that it can't read (it reads a field or input file only for an endpoint that item 2 of What it denies counts as GraphQL, a REST path whose last segment is `graphql` included, never for another REST call), it denies the command when it names one of those verbs, or `collaborators`, `rulesets` or `<path>/protection` from the [repository access](#keep-repository-access-with-the-human) paths, and its reason says it couldn't read it. A command without them passes.
- **Everywhere**: it denies in a cloud session too, since one that `ready-for-agent` starts has no human to ask. Its reason tells the agent to leave the action to the human.
- **T3 Code**: it gives Claude Code its own MCP tools for merging a pull request and for submitting a review, which can approve one, both [approved in advance](harness-guide.md#set-it-up). This hook never sees them, since it reads only Bash commands. The `mcp__t3-code__pull_request_merge` and `mcp__t3-code__pull_request_review` rules in `permissions.deny` block them.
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

### Keep repository access with the human

The `allow` rule `Bash(gh api *)` in `.claude/settings.json` approves every `gh api` call that no `deny` rule or hook stops, and the login may have admin rights. So the same hook leaves changes to the repository's collaborators, rulesets and branch protection to the human, in Claude Code and Codex alike. No text rule stands beside it, since none can tell a write from a read. The `main` ruleset, which covers the merges the hook misses, holds only while no agent can change it.

- **What it denies**, in `.agents/hooks/repositoryAccess.ts`:
  1. A `gh api` or `curl` call that writes to a path with a `collaborators` or `rulesets` segment, or with `branches/<branch>/protection`, and to anything under them. It reads the path past the same spellings as a GraphQL endpoint's (item 2 of What it denies [above](#block-merging-and-discarding)). A call writes when its method is not `GET` or `HEAD`. With no method given, `gh api` writes once it has a field or `--input`, and `curl` once it sends a file (`-T`, `--upload-file`) or a form (`-F`, `--form`, `--form-string`), or data (`-d`, the `--data*` options, `--json`) without `--get`, which turns only data into a read.
  2. `gh api graphql` with a mutation that creates, updates or deletes a repository ruleset or a branch protection rule, in a field or in a file.
- **What it lets through**: reads of the same endpoints, and `rules/branches/main`, which `npm run pr:checks` reads.
- **What it denies by mistake**: a write to another endpoint whose path has one of those segments, such as `contents/rulesets/<file>`.
- **What it can't catch**, which no ruleset or review covers:
  1. What the hook can't catch [above](#block-merging-and-discarding): a script or interpreter, a query in a variable, an unknown wrapper, and an edit to the hook itself. A hook that can't start lets the command through.
  2. A variable that holds the `collaborators`, `rulesets`, `branches` or `protection` segment (`"repos/o/r/$E"`) or the method's flag (`gh api $OPTS …`), a `${…}` with a `#` or `?` before the segment, since the hook cuts the path there, and a segment spelled with a brace list or a curl URL glob (`{rulesets}`).
  3. A GraphQL mutation sent with `curl`, and a `curl` call whose method or URL comes from a config file (`-K`), that sends a body with `--expand-data`, or that sends only data and cancels an earlier `--get` with `--no-get`. With `--next`, a part that sends a body with no `-X` gets past it when another part names `GET`, and one that sends only data also when another part takes `--get`.
  4. Other administrative endpoints, such as invitations, secrets, environments, webhooks, deploy keys, and the repository's own settings, transfer and deletion.

### Keep out of the hosted Supabase projects

The Preview and Production Supabase projects are left to the human: a command there can change what the app shows, and what an agent reads goes to its model provider, which must never get the private production data that [only Production may hold](deployment-guide.md#loading-production-data). So the same hook, with deny rules beside it, keeps agents from reaching either, and the human takes the steps by hand in the [Deployment Guide](deployment-guide.md#releasing-a-database-change) and the [Backup Guide](backup-guide.md). Which data scripts agents may use is in the [Deployment Guide](deployment-guide.md#loading-production-data).

- **What it denies**, in `.agents/hooks/hostedProject.ts`: a Supabase CLI command, run as `supabase` or through `npx`, `npm exec`, `pnpm`, `yarn` or `bunx`, that reaches a hosted project: `link`, `db push`, `--linked`, and `--remote` unless its value is a database URL whose host is `127.0.0.1` or `localhost`, since a bare `--remote` targets the linked project and `--remote=<ref|branch>` a hosted one. Read-only queries count too: they read the data. It also denies the [backup script](backup-guide.md), started as `npm run supabase:backup`, the same with another of those runners or `node --run`, or `node tools/supabase/takeBackup.ts`, unless its only argument is `local`, and the [restore script](backup-guide.md#restore-a-backup), started in the same ways as `supabase:restore` or `restoreBackup.ts`, unless its first argument is `local`: on macOS both reach a hosted project.
- **The rules beside it**: in `.claude/settings.json`, `Bash` deny rules for `supabase db push`, `supabase link`, `--linked` and a bare `--remote`. In Codex, the `forbidden` prefix rules in `.codex/rules/hosted-project.rules` for `supabase link` and `supabase db push`, with or without `npx`. A text rule can't tell a local `--remote=<url>` from a hosted one, so the hook alone denies `--remote=<value>`. It alone denies the two scripts too.
- **What it denies by mistake**: `db push --local`, since every `db push` is denied, and a `node` command that only names one of the two scripts, such as `node --check tools/supabase/takeBackup.ts`. The `Bash` deny rules match text anywhere, so they also refuse a commit message that names one of their commands.
- **What it can't catch**:
  1. A hosted project reached another way: `db diff --from` or `--to` naming one, `--db-url` or `psql` with a hosted URL, a local `--remote=<url>` that is a tunnel to one, the CLI's Management API commands (`projects`, `branches`, `secrets`, `functions`, `storage`), and a runner other than those above. The `supabase link` login in the container's home volume makes those work. The per-user [agent sandboxes](harness-guide.md#agent-sandboxes) hide that login, within [their limits](harness-guide.md#what-the-sandboxes-dont-cover). On macOS, also either script started in a way the hook doesn't read, such as `npx node tools/supabase/takeBackup.ts`, `node -e`, or behind a wrapper such as `timeout`.
  2. On Codex, a session in a project you haven't trusted yet ([Codex setup](harness-guide.md#codex-setup)).
  3. A migration in an agent's pull request, whose SQL runs on the Preview project before anyone reviews it, so it can delete or expose what Preview holds. [ADR 0040](../adr/ADR0040-migrations-reach-separate-supabase-projects-and-private-data-stays-in-production.md) accepts this risk while that is only public production data and made-up rows.
  4. An agent that reads neither `.claude/` nor `.codex/`, and an edit to the hook itself, as for [the test-edit hook](#ask-before-a-test-edit).

### Keep to the Supabase data folders agents may use

Git ignores `supabase/data/`, so no pull request shows what an agent does there, and what it reads goes to its model provider. The [Deployment Guide](deployment-guide.md#loading-production-data) says what each folder holds and what agents may do in it: nothing in `production/`, and only read in `preview/backups/`. Four things enforce that:

1. **The dev container** lays an empty, read-only volume over `supabase/data/production/` (`.devcontainer/devcontainer.json`), so the real files aren't there to read. It covers the main checkout, the only one with the mount.
2. **The hook**, in `.agents/hooks/dataFolders.ts`, in every checkout:
   - It denies a command with a word or a redirection target that names a path in `production/`, resolved from the folder the command runs in, also glued to a short option (`-f<path>`), after a `=` (`--file=<path>`), after an `@` as `curl` and `gh api` read files (`-F body=@<path>`), or after a `=<` as `curl` does.
   - It denies a command that writes to a path in `preview/backups/`: an output redirection; `rm`, `rmdir`, `unlink`, `shred`, `mv`, `touch`, `mkdir`, `truncate`, `tee`, `chmod`, `chown` and `chgrp`; the destination of `cp`, `install`, `ln` and `rsync`; `sed -i`, `perl -i`, `dd of=`, `find -delete` and `supabase db dump`. It also denies `rm`, `mv` and `find -delete` on `supabase/data/` or `preview/` as a whole.
   - In Codex, it denies an `apply_patch` edit to a file in either folder. The sandbox alone doesn't stop one: Codex asks for approval instead, and its [approval reviewer](harness-guide.md#set-up-the-sandboxes) approved such a patch in a test. It also denies a patch it can't read.
3. **Claude Code's deny rules** in `.claude/settings.json`: `Read` on `production/`, which also refuses Edit and Write, and `Edit` on `preview/backups/`. They start with `//**/`, so they hold in every checkout.
4. **The per-user [agent sandboxes](harness-guide.md#set-up-the-sandboxes)**, for the paths they name, which are those of the dev container's main checkout: they stop a shell command that the hook doesn't recognize.

- **What the hook denies by mistake**: a command that only spells such a path, such as `grep -rn supabase/data/production docs`; write the pattern so that it isn't the path, such as `'supabase/data/productio[n]'`.
- **What the hook can't catch**. The sandboxes stop these in the dev container's main checkout, except in a command that runs [outside them](harness-guide.md#what-the-sandboxes-dont-cover):
  1. A path the command doesn't spell: a glob or brace list (`cat supabase/data/prod*/scripts/a.sql`), a variable, a symlink, a folder it reads or changes through a parent (`grep -r x supabase`, `rm -rf supabase`, `rsync --delete` into `preview/`), a folder reached with `pushd` or `tar -C`, a relative path after a subshell that ran `cd`, and a script or interpreter that opens the file itself.
  2. A write to `preview/backups/` by a command or option not named above, such as `curl -o`, `sort -o`, `tar -x`, `gzip` or `find -exec rm`, or behind a wrapper the hook [doesn't skip](#block-merging-and-discarding), such as `xargs` or `timeout`.
  3. An option spelled in a way it doesn't read: a `curl` form file with its name in quotes, second in a list, or read with `<` after `--form=`, and an option with a value after the destination of `cp`, `install`, `ln` or `rsync`, such as `-m 644`.
- **On the host**, no volume hides `production/`, and the sandbox examples don't name its paths, so in a checkout there only the hook and the deny rules keep an agent out of the real files.
- **What nothing here catches**: `sudo umount` in the dev container, which uncovers the host's files in `production/`; an agent that reads neither `.claude/` nor `.codex/`, outside the dev container for `production/`; on Codex, a project or a hook you haven't trusted yet ([Codex setup](harness-guide.md#codex-setup)); and an edit to the hook itself, as for [the test-edit hook](#ask-before-a-test-edit).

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
