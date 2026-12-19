# Guides

A guide in `docs/guides/` is a how-to for a codebase workflow. `AGENTS.md` points an agent at a guide before a task, and the agent follows it literally, so one wrong command or path derails every later run. Each guide must **work as written**: the code and tooling are evidence about whether it works.

## Gather

Gather the sources of truth: every file in `docs/guides/`, the standards and guides sections of `AGENTS.md`, `docs/standards/`, the accepted ADRs in `docs/adr/`, the skills that read a guide (grep `.agents/skills/` for the guide's name or folder), and the tooling the guides name (package scripts, configs, CI workflows, migrations, `supabase/`, `vercel.json`). Done when every path, command, script, config key and env var a guide names has been opened or looked up.

## Checks

Run only read-only commands: open files, `--help`, `--list`, `status`, `gh` reads. A command that deploys, writes to a remote, mutates a database, or starts a long-running service is verified by reading its definition. Every step, command and claim of every guide gets a verdict: works, or a finding.

- **Works**: each command exists and takes the flags and arguments the guide gives; each path, file, script and env var exists; steps run in an order that succeeds.
- **Drift**: each claim matches the codebase today: file names, scripts, config values, lists of members, tool behaviour. A thing that doesn't exist yet and a thing that was removed are both drift. Narratives that age ("fine at current traffic", "X is installed") are drift candidates.
- **Rule**: a guide holds steps and facts. A statement the code can violate ("must", "never", a criterion every change satisfies) belongs in `docs/standards/` or an ADR, and the guide points to it.
- **Agreement**: no conflict with an accepted ADR, a standard, or `AGENTS.md`; every cross-reference link resolves; every guide has a trigger in the `AGENTS.md` guides list, and every trigger names an existing guide.
- **Contract**: a guide that a skill reads (issue tracker, triage, ...) supplies what that skill expects: the sections, labels and operations it asks for. Check each `gh` command and API endpoint against `gh ... --help` and the skill's text.
- **Source of truth**: a guide points at config or code instead of copying it, because a copy is a cache that goes stale. A copy is justified only when the lookup is expensive or the value is a gotcha no config confesses.
- **Leftovers**: template text, placeholders, instructions for the guide's own author, and sections that no step or reader uses.

## Fixes

Fix what is unambiguous: drift, broken links and paths, leftovers, rules moved out to a standard (with the standard's `AGENTS.md` trigger intact).

Ask the user, with a recommendation, about every item that adds, changes or removes a rule, changes a documented workflow, or needs a code or tooling change to make a guide work.

When `docs/guides/skills-guide.md` is in scope, also call the Skill tool with `sync-skills-guide` while fixing: comparing that guide's rows with their skills is its job, on top of these checks.
