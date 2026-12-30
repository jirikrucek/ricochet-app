# Evals Guide

How to run the **review lens eval** in `evals/`, read its result and add a case to it. The eval runs the quality lens (`code-review-and-quality`) on diffs whose defect is known, and prints how often the lens finds it, per harness, model and thinking level.

## Run it

Only a human or a session they ask starts the eval, with its npm script: it is in neither `npm run verify` nor a workflow, since every run spends tokens of the Claude Code and Codex subscriptions.

```bash
# every case on two configs, three runs of each
npm run eval -- --config claude:sonnet:medium --config codex:gpt-6.2-sol:medium --repeat 3

# two cases on one config
npm run eval -- --config claude:opus:high --case sex-filter-or --case clean-type-class-font-size
```

- **`--config <harness>:<model>:<effort>`**, once per config: the harness is `claude` or `codex`, and the model and the thinking level are passed to the harness as written, so they take the names its `--model` and `--effort` options take. The [Harness Guide](harness-guide.md#sub-agent-models) says which model and thinking level a real dispatch gives the lens.
- **`--case <id>`**, once per case: the name of a file in `evals/cases/` without `.json`. Without it, every case runs.
- **`--repeat <n>`**: how many runs each case gets on each config, 1 without it. A lens's report differs from run to run, so compare pass rates over several runs, never two single runs.

Start it from a normal terminal, where both harnesses are logged in. An agent session runs it outside its sandbox ([Harness Guide](harness-guide.md#commands-that-need-to-leave-the-sandbox)): inside, every run ends with `Not logged in`.

The runs go one after another, each in a checkout of its own that is removed after it. A run that ends without a report, such as one with no login or one stopped after 30 minutes, is listed at the end and not stored, and the script exits with 1.

## Read the result

The script prints one column per config:

1. **A row per case**: the runs that passed out of the stored ones, such as `2/3 (67%)`, and `-` when the config has no run of the case.
2. **`all cases`**: the same over every case.
3. **`input tokens`**, **`of them cached`**, **`output tokens`**: the sums over the config's runs, as the harness reports them. The input tokens count the cached ones too.
4. **`Runs that did not pass`**: each failed run with the grader's reason.

`evals/grader.ts` decides a pass from the report alone, with no model:

- **A planted case** passes when one finding names the expected file, a line inside the expected line window, one of the expected keywords in its text, and the expected severity or one step from it (`suggestion`, `important`, `critical`). A keyword that starts with a letter or a digit counts only at the start of a word: `sync` finds "syncing" and not "async".
- **A clean case** passes when every finding of the report is a `suggestion`. A finding with a severity the grader can't read fails it.
- **A report with no findings block** fails, as does one whose block can't be read. The block is a fenced JSON list of the findings that the eval's prompt asks the lens to end its report with.

A failed run is not always a miss of the lens: a report that names the defect in words no keyword covers fails too. Read the report in the stored run before you conclude anything from a failure, and add the missing keyword to the case when the finding is right.

## Stored runs

Each run is stored once in `evals/runs/<case>/<harness>-<model>-<effort>/<inputs>/<repeat>.json`, with the raw report, the harness and its version, the models and the token counts, and is never changed. The folder is gitignored, and belongs to the checkout that made it: a new worktree starts with none.

The script starts an agent only for a run that isn't stored, so a second run of the same command starts none and prints the same result. `<inputs>` is a digest of what the run tests besides its config: `AGENTS.md`, `CLAUDE.md` and every skill as they are in the working tree, the prompt, and the case's base, head and planted patch.

| You change | The next `npm run eval` |
| --- | --- |
| A skill, `AGENTS.md` or the prompt | Starts new runs under a new digest, and leaves the old ones in place |
| A case's commits or patch | Starts new runs of that case |
| How a run starts or what its checkout holds (`evals/adapters.ts`, `evals/checkout.ts`) | Reuses the stored runs, which the digest doesn't cover: delete `evals/runs/` first |
| A case's `expected`, or the grader | Grades the stored runs again, and starts no agent |
| Nothing | Starts no agent |

**Compare a lens before and after an edit**: run the eval with `--repeat` before the edit, make the edit, and run the same command again. Each run of the command prints the result of the setup the working tree holds at that moment.

To run a stored run again, delete its file.

## What a run gets

`evals/checkout.ts` builds each run's checkout, a new repository in the temp folder with two commits:

1. **The base**: the case's base commit, with today's `AGENTS.md`, `CLAUDE.md` and skills in place of its own, and without `evals/`.
2. **The change**: the case's head commit on top of it, with the same setup, the planted patch applied, and the head's own message and date.

So the diff a lens reviews shows only the case's change and its planted defect, and a run tests the skills as they are now. The checkout holds no case file, no commit after the case's head, such as the later fix, and no remote. Neither it nor the run's environment names the path of the repository the eval runs from.

`evals/prompt.ts` builds the prompt from the brief in `.agents/skills/assess-through-lenses/SKILL.md` and the lens table of `.agents/skills/assess-code-health/SKILL.md`, so it carries what a real dispatch sends, with no focus, and adds the request for the findings block.

`evals/adapters.ts` holds the options each harness starts with, and the reason for each. Both start with the hooks off, without the user's settings, rules and memory, and with read-only tools. Both are also denied reading the folders that `deniedReads` there gives: Codex in a permissions profile, Claude Code as Read deny rules. The eval stops before its first run when the temp folder lies inside one of them, and says so.

### Limits

1. A run is a headless session of its own, not a sub-agent of a session, so it has none of the dispatching session's context, and the hooks a real dispatch runs under are off.
2. Read-only means a run can't write. The [sandbox settings](harness-guide.md#agent-sandboxes), hooks and rules that keep an agent's session out of the logins and the [production data](hooks-guide.md#keep-to-the-supabase-data-folders-agents-may-use) are off with the rest, so the denied folders are what keeps a run out of them, and out of the case files in each checkout. A Codex lens can read any other file the user can. That includes the temp folder, where the runs' checkouts are built and which can hold what agent sessions left there: their command output, their scratch files, and folders named after a worktree with its branch. Claude Code also denied each read outside the checkout that was tried, but its rules are permission rules and not a limit of the operating system, so a command it doesn't take for a read could get past them. A tool that runs outside the harness's sandbox, such as an MCP server of a plugin the user installed in Codex, is not bound by the denied folders, under either harness, and no run was checked for one.
3. The planted defects are written for the eval, apart from `language-select-local-state`, whose defect is the one `main` once had.
4. A pass rate says how often the lens reports the known defect, not how good the rest of its report is.

### What each harness loads in a fresh checkout

Observed on 2026-12-25 with codex-cli 0.180.0 and Claude Code 2.1.358, in a new checkout neither harness had seen. Check these again after a harness update that changes how a run starts.

**`codex exec`**:

1. It loads `AGENTS.md` and lists the skills in `.agents/skills/`: `codex debug prompt-input` shows both in the prompt. It has no skill tool, and reads the lens's `SKILL.md` with a shell command.
2. A new checkout is untrusted, so it loads none of the checkout's `.codex/` config and hooks: a `Stop` hook in `.codex/hooks.json` did not run, with `--dangerously-bypass-hook-trust` either. `--disable hooks` turns the user's own off.
3. With `--sandbox read-only`, `git log` ran and `touch` was denied. `cat /etc/hostname` printed the file: the sandbox limits writes, not reads. `--sandbox` also wins over a permissions profile given with it, so the eval passes the profile alone, with `--config`, which the help of this version marks as deprecated and offers no other option for.
4. With the eval's profile, which extends `:read-only` and denies the home folder and the folder of the checkouts, `git log` ran and `touch` was denied. Codex refused `head` on `~/.profile` and on a file of this checkout, `ls` on `~/.config` and on the folder of the checkouts, and `git -C`, `git --git-dir` and `git grep --no-index` aimed at a checkout, each as a denied read. `cat /etc/hostname` still printed the file. A command can also print that `~/.bashrc` can't be read, which changes nothing else. A run of `preview-badge-inverted` found the defect.
5. `--ignore-user-config` keeps the login. The user's plugin skills stay listed beside the checkout's. With `--disable plugins` the model twice reported the lens skill as unavailable, so the eval doesn't pass it.
6. Its events give the tokens of each turn and no model name, so a stored run names the model the config asked for.

**`claude --print`**:

1. With `--setting-sources project` it loads `CLAUDE.md`, which imports `AGENTS.md`, and the skills in `.claude/skills/`, and invokes the lens with its Skill tool.
2. The checkout's `.claude/settings.json` is a project setting, so its hooks load: a `Stop` hook ran. With `--settings '{"disableAllHooks": true}'` it did not.
3. In the `dontAsk` permission mode, `git log` ran, and `touch`, a Read of `/etc/hostname`, and `cat /etc/hostname` and `ls /usr/share/doc` in the shell were denied, with no rule of the eval's own.
4. With the eval's deny rules for the same two folders, the Read tool refused `~/.profile` and a file of this checkout as in a folder the permission settings deny, and the Grep and Glob tools refused this checkout. The shell refused `head` and `ls` in both folders and `git grep --no-index` on a file of this checkout, each by name and no longer with the permission mode's message, and `git -C` and `git --git-dir` aimed at a checkout with the permission mode's message, as it would without the rules. A run of `preview-badge-inverted` found the defect.
5. Its result gives the tokens per model, which can include a small model the harness uses on its own, so a stored run can name more than one model.
6. Not checked: whether `--setting-sources project` leaves out a `~/.claude/CLAUDE.md`, which the machine had none of. The Claude Code documentation doesn't say.

## Add a case

A case is `evals/cases/<id>.json`, with `<id>.patch` beside it when its defect is planted:

```json
{
  "description": "What the commit does. Planted: what the defect is.",
  "base": "<the 40 characters of the head's parent SHA>",
  "head": "<the 40 characters of a commit on main>",
  "expected": {
    "file": "src/domain/players/queryPlayers.ts",
    "lines": [29, 37],
    "keywords": ["||", "either", "both"],
    "severity": "critical"
  }
}
```

1. **Pick the commit**: one on `main` from before the case exists, whose diff a reviewer reads in a few minutes. The base is an ancestor of the head, usually its parent.
2. **Plant the defect**, for a planted case: edit the head's version of a file the commit changes, so the defect reads as part of the change, and save the edit as `<id>.patch` in the form `git diff` prints. Plant one defect, a kind the quality lens covers, and leave no comment or name that gives it away. A case whose head already has a defect that `main` fixed later takes `expected` and no patch.
3. **Write `expected`**: the file, the first and last line of the window the defect sits in, counted in the file after the patch, the severity the lens's skill gives such a defect, and the keywords in lowercase. A finding needs one keyword, so list the words a reviewer would name the defect's cause or effect with, cut to the stem they share (`revers` for "reversed" and "reversal"), and none so general that a finding on something else in the window has it, such as `never` or `always`.
4. **A clean case** has neither `expected` nor a patch. Pick a commit with no known defect. When the lens reports an `important` finding on it that holds, the case isn't clean: drop it, or make it a case with `expected`.
5. **Check the checkout**: `npm run eval -- --dry-run --case <id>` starts no agent, and prints the checkout's commits, the files its diff changes, the lines of the window and the prompt. The window must show the defect.
6. **Run it**: run the case on one config per harness and read both stored reports. Adjust the keywords and the window to how the reports name the defect, which starts no new run.
7. **Run `npm run test:unit`**: `evals/cases.unit.test.ts` reads every case file.

## A run fails

- **`Not logged in`**: the eval runs inside an agent sandbox, which hides the harness logins. Start it from a normal terminal.
- **`the report has no findings block`**: the lens ended without the JSON block the prompt asks for, or with one the grader can't read: not JSON, without a `findings` list, or with an entry that is not an object. Read the stored report: when the lens's skill now ends its report another way, change the request in `evals/prompt.ts`.
- **`has no line` or `has no lens table row`** on start: a skill no longer holds the brief or the lens's row in the form `evals/prompt.ts` reads. Update `briefOf` or `lensSkill` there to the new form.
