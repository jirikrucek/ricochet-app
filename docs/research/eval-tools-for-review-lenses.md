# Eval tools for the review lenses

Researched 2026-12-25. Tool claims come from shallow clones of each tool's repository and the vendors' docs. No eval was run.

## Question

Which tool should run a small regression eval of the review lenses that `/assess-code-health` and `/assess-production-readiness` dispatch: 10-15 diffs from this repository's history with one planted defect each, plus clean diffs, run several times per case on 2-3 model tiers? The same cases and graders must run through Claude Code, Codex and OpenCode, without ties to one vendor's harness or account.

## Recommendation

**Write a small TypeScript runner in this repository, with one adapter per harness and no new dependency.** A case is a commit pair plus the expected findings; a config is `{harness, model, effort}`; the grader is a deterministic function with unit tests in Vitest. An adapter runs `claude -p`, `codex exec` or `opencode run`, so harness independence does not rest on a third party. Every candidate that is harness-agnostic still needs per-harness work, extra runtimes or licence exceptions that cost more than the runner at this size.

**Runner-up: promptfoo with its `exec:` or custom JavaScript provider.** It adds a config matrix, `--repeat`, assertions, an LLM judge and a report viewer, in npm. The price is 643 locked packages, three licence-check failures to review, and default telemetry. Switch to it if the matrix report becomes worth that. The cases, grader and adapters carry over.

Borrow two ideas from smevals: store each run immutably (raw output, model, harness version, tokens), and grade separately, so a changed grader can re-grade old runs for free.

## Decisions after the research

The owner decided these on 2026-12-25, after reading the findings. The sections below still describe all three harnesses, as researched.

- **Harnesses**: the eval covers Claude Code and Codex for now. OpenCode is left out, so its adapter and its unverified points below do not block the runner.
- **Login**: runs use the subscription logins, not API keys.
- **Trigger**: a human starts each run by hand. The eval stays out of CI and out of `npm run verify`, so it cannot use up the subscription limits unattended.

What follows for the runner: it needs a way to run a subset (one lens, one tier, chosen cases) and to skip runs already stored, so a run can be sized to the limit left and resumed later.

## Comparison

"Agnostic" asks whether the same cases and graders run through all three harnesses, with harness and model as configuration.

"Account, data sent" lists the account each tool asks for and the data the tool itself sends. Whichever tool runs it, a lens run also sends the prompt, the diff and whatever the lens reads to the model provider, under the harness's login or, with Inspect AI, under a provider API key.

| Tool | Agnostic | How a case invokes the agent: Claude Code / Codex / OpenCode | Deterministic grader / LLM judge | Repeats, matrix | Isolation | Account, data sent | Licence, latest release | Runtime |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Own runner | Yes | own adapter for each | own code / own call | own loop | own git clone | none of its own | repo's own | Node 24 |
| promptfoo | Yes | built-in SDK providers or any command: yes / yes / yes | yes / yes | `--repeat`, providers matrix | `copy_working_dir` with SDK providers; own script for `exec:` | none needed; telemetry on by default | MIT, 0.128.0, 2026-12-12 | Node |
| smevals | Yes | any executable per config: you write all three | yes / you write it | `-n`, `-m`, `-c` | run directory only | none | MIT, 0.2.0, 2026-07-17 | Python 3.10+ |
| Coder Eval | Yes | built-in harnesses: yes / yes / yes | yes / yes | repeats, A/B variants | temp dir or Docker | none needed; telemetry on by default, to Azure | Apache-2.0, v0.12.20, 2026-12-11 | Python 3.13+, uv |
| Harbor | Yes | built-in agents: yes / yes / yes | yes (verifier) / you write it | samples, agents, models | containers (Docker or cloud) | none for local Docker; PostHog telemetry | Apache-2.0, v0.31.0, 2026-12-21 | Python 3.12+, Docker |
| Inspect AI + Inspect SWE | Partly | built-in agents, model calls proxied: yes / yes / yes | yes / yes | epochs, models | Docker or k8s sandbox | model API keys | MIT, inspect_swe 0.3.6, 2026-12-15 | Python 3.11+, Docker |
| agent-skill-eval | Yes | built-in: yes / yes / yes | yes / yes | `--runs`, agents | fresh workspace; Harbor backend | judge needs an API key | MIT, v0.9.0, 2026-11-15 | Python 3.12+ |
| mozg-eval | Yes | built-in drivers: yes / yes / yes | not verified | yes | temp HOME | not verified | MIT, v0.3.0, 2026-12-09 | Python 3.13+ |
| stream-eval | Yes | built-in adapters: yes / yes / yes | trigger and synthesis fixtures | `--runs` | not verified | none found | MIT, v0.3.0, 2026-09-01 | Python |
| vitest-evals | Only via own harness | `createHarness`: you write all three | yes / yes | not verified | own | none found | Apache-2.0, 0.19.0, 2026-12-01 | Node, Vitest 5 |
| `claude plugin eval` | **No** | Claude Code only | no custom code / yes | `--runs`, `--model` | temp home and workspace, OS sandbox for shell | your Claude credential; may publish the report | part of Claude Code | Claude Code |
| `/eval-builder` | **No** | Claude Code `/code-review` only | judged by the model | 3 reviews per PR | not documented | Claude subscription required | part of Claude Code, beta | Claude Code |
| skill-creator evals | **No** | `claude -p` and Claude subagents | scripts and grader subagent | runs, with/without skill | subagents | your Claude credential | Apache-2.0 | Claude Code, Python |

## Per tool

### Claude Code: `/eval-builder` ([docs](https://code.claude.com/docs/en/eval-builder.md))

- Runs `/code-review` on old pull requests and tests `REVIEW.md` rules; it can also test a Claude Approvals classifier. The page documents no other target, so it cannot run a lens skill.
- Public beta. Needs a Claude subscription (API keys are not supported) and telemetry left on.
- Reports recall and noise, three reviews per pull request by default, at `high` effort.
- Fails the agnostic criterion. Its method is worth copying: bug-introducing pull requests plus healthy ones, a held-out third once there are 20, and two baseline runs to see the noise.

### Claude Code: `claude plugin eval` ([docs](https://code.claude.com/docs/en/plugin-evals.md), `claude plugin eval --help` on 2.1.358)

- Cases are `prompt.md` or `case.yaml` plus graders: `regex`, `tool_used`, `tool_order`, `file_exists`, `llm`, `baseline`. "There are no custom-code graders."
- Three runs per case by default, a with/without-plugin baseline, a cost ceiling, JSON and HTML results.
- The target must be a plugin. Project `.claude/`, `CLAUDE.md` and personal config do not load, so the lens skills and `AGENTS.md` would have to be packaged or injected. A `scaffold_script` can build the git checkout.
- Fails the agnostic criterion.

### skill-creator ([anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/skill-creator))

- `scripts/run_eval.py` shells out to `claude -p` and tests whether a skill's description triggers. Output quality runs are driven by the model through subagents, with `scripts/aggregate_benchmark.py` for pass rate, time and tokens.
- Its case format and that of `claude plugin eval` are not interchangeable (plugin-evals docs). It is an interactive authoring aid, not a regression runner. Fails the agnostic criterion.

### smevals ([repository](https://github.com/prime-radiant-inc/smevals), `README.md`, `src/smevals/cli.py`)

- Runner and checker are any executables that receive environment variables. Runs are immutable and re-gradable; `report`, `serve` and `build` give reports.
- It supplies no harness adapter, no checkout preparation, and runs serially as far as `cli.py` shows. Dependencies are `click` and `pyyaml`.
- Own notes call it experimental (`ABOUT.md`). The dev container has `python3` but no `uv` or `uvx`.

### promptfoo ([repository](https://github.com/promptfoo/promptfoo))

- Providers: `anthropic:claude-agent-sdk`, `openai:codex-sdk`, `opencode:sdk`, plus [`exec:` scripts](https://www.promptfoo.dev/docs/providers/custom-script/) and custom JavaScript (`site/docs/providers/`). Custom providers can return `cost` and `tokenUsage`; `exec:` returns only text.
- The SDK providers load project skills (Claude needs `setting_sources: ['project']`; Codex reads `.agents/skills`; OpenCode needs the `skill` tool enabled) and support `copy_working_dir`.
- **The SDK route fails the dependency standard:** `@anthropic-ai/claude-agent-sdk` declares `SEE LICENSE IN README.md`, which `checks/licenses.ts` rejects. Only the own-adapter route is practical, which removes much of promptfoo's advantage.
- Promptfoo alone (lockfile resolved in a temporary directory, checked with `isCompatible`): 643 packages; rejected: `argparse@3.0.5` (PSF-2.0), `sylvester@0.0.21` (no licence declared, optional), `@modelcontextprotocol/server-filesystem@2.4.1` (`SEE LICENSE IN LICENSE`, optional). Install scripts: `esbuild`, `fsevents`.
- Always pass `--no-cache`: results are cached, and each `--repeat` index replays its own cache entry ([caching](https://www.promptfoo.dev/docs/configuration/caching/)).
- Telemetry is on by default (`PROMPTFOO_DISABLE_TELEMETRY=1`; `site/docs/configuration/telemetry.md`).
- "Promptfoo is now part of OpenAI", still MIT (`README.md`). It is not tied to OpenAI models or accounts.

### Coder Eval ([UiPath/coder_eval](https://github.com/UiPath/coder_eval))

- The closest purpose-built match: eight harnesses including the three, selected by `agent.type`; `run_command` and `llm_judge` criteria; `--repeats`; token and cost records; skills staged into each harness.
- Needs Python 3.13 and `uv`; each harness beyond Claude Code is an extra. The Codex extra pins its own SDK and binary, so it would not test the installed CLI.
- `CHANGELOG.md` on `main` describes 0.20.0, a full rewrite, as unreleased, while the latest tag is v0.12.20. The `README.md` describes `main`.
- Telemetry on by default (`TELEMETRY_ENABLED=false` turns it off).

### Harbor ([repository](https://github.com/harbor-framework/harbor)) and agent-skill-eval ([repository](https://github.com/tardigrde/agent-skill-eval))

- Harbor installs the agent CLI in a container per trial and copies skills into each harness's skills folder (`src/harbor/agents/installed/`). Each case becomes a task with its own environment: more setup than 15 cases justify. `HARBOR_TELEMETRY` controls telemetry (`src/harbor/telemetry.py`).
- agent-skill-eval compares with-skill and without-skill runs of one skill. The lens eval asks about defects in diffs across tiers, so the baseline is not what we need.

### mozg-eval and stream-eval

[mozg-eval](https://github.com/DoctorMozg/mozg-eval-pipelines) asks whether the right skill fires, whether the task succeeds, and whether the setup beats no setup. [stream-eval](https://github.com/j-256/stream-eval) tests skill triggering and synthesis. Both are young, aimed at other questions, and Python.

### Inspect AI ([repository](https://github.com/UKGovernmentBEIS/inspect_ai), [Inspect SWE](https://meridianlabs-ai.github.io/inspect_swe/))

- Strong on scorers, epochs and logs. Inspect SWE runs Claude Code, Codex CLI and OpenCode inside a sandbox and routes their model calls through Inspect's model API (`docs/index.qmd`).
- That needs provider API keys, not the harness logins, and measures the harness behind a proxy rather than as the repo runs it.

### Others

- **Evalite:** deprecated ("No longer maintained", `npm view evalite deprecated`).
- **vitest-evals:** built-in harnesses cover the AI SDK, OpenAI Agents and Pi AI libraries, not coding-agent CLIs. Usable as a shell for own adapters, but it adds packages for little over plain Vitest.
- **Braintrust:** `bt eval` with `BRAINTRUST_API_KEY` in its quickstart; `noSendLogs` exists in `js/src/framework.ts`. A hosted platform with no coding-harness support found.
- **LangSmith / OpenEvals:** OpenEvals is a grader library; LangSmith is the hosted runner. **DeepEval:** Python metrics library tied in its README to the Confident AI platform. Neither offers a coding-harness runner that I found.

## Headless runs, which any runner needs

| | Claude Code | Codex | OpenCode |
| --- | --- | --- | --- |
| Command | `claude -p "<prompt>"` | `codex exec "<prompt>"` | `opencode run "<prompt>"` |
| Machine output | `--output-format json` or `stream-json` | `--json` (JSONL), `--output-schema`, `-o` | `--format json` (JSONL) |
| Usage and cost | `total_cost_usd` and per-model breakdown, a client-side estimate | `turn.completed.usage`: tokens only, no cost | `step_finish` carries tokens and cost |
| Model and effort | `--model`, `--effort` | `-m`, `--effort` | `-m provider/model#variant` |
| Skills read from | `.claude/skills` (symlinks here) | `.agents/skills`; `$name` invokes | `.agents/skills` and `.claude/skills` |
| Permissions | `--allowedTools`, `--permission-mode` | `-s read-only` is the default | `--auto` approves what is not denied |

Sources: [Claude headless](https://code.claude.com/docs/en/headless.md) and `claude --help`; [Codex non-interactive](https://learn.chatgpt.com/docs/non-interactive-mode), [Codex skills](https://learn.chatgpt.com/docs/build-skills) and `codex exec --help` (0.180.0); [OpenCode](https://github.com/anomalyco/opencode) `services/site/src/docs/content/cli/commands.mdx`, `skills.mdx`, `packages/cli/src/commands/commands.ts` and `packages/cli/src/run/noninteractive.ts`. OpenCode's cost field is filled only for some providers ([Coder Eval's note](https://github.com/UiPath/coder_eval/blob/main/docs/agents/OPENCODE.md)).

## What the dependencies standard requires

From `docs/standards/dependencies-standard.md`:

| Requirement | Own runner | promptfoo |
| --- | --- | --- |
| Choose from the stack first (TypeScript, npm, Vitest) | meets | npm, but not in the stack; may be a material decision |
| Lockfile in sync (`npm ci`) | no change | met by committing both files |
| Licences compatible with AGPL-3.0 (`npm run licenses:check`) | no change | fails until the three packages above are reviewed or listed |
| First-load bundle budget | unaffected | unaffected (dev dependency) |
| Install scripts read and approved | none | `esbuild` needs a reviewed `allowScripts` entry; `fsevents` is already denied |
| CI job runs `corepack enable npm` | applies if a job is added | same |

The standard sets no version-pinning rule beyond the lockfile. A Python tool would add a second package manager that neither the stack nor the dev container has.

## Traps the runner must handle

These follow from this repository and apply to whichever tool is chosen.

- **Stop hook.** `.claude/settings.json` and `.codex/hooks.json` run `runFastChecks.ts`, which fires in a dirty checkout and can force extra turns. For Claude Code pass `--settings '{"disableAllHooks": true}'` ([hooks docs](https://code.claude.com/docs/en/hooks.md)). The Codex equivalent is unverified.
- **Answer leakage.** A lens has a shell. Its checkout must not contain the case file, or the commits after the planted one, such as the later fix.
- **Old commits, current skills.** Overlay today's skills and `AGENTS.md` on the old commit, and commit the overlay into the base so it does not show in `git diff <base>`.
- **Prompt fidelity.** Build the prompt from the brief in `assess-through-lenses`, so the eval tests what a real dispatch sends.
- **User config.** Personal memory and settings can leak into runs; restrict them (for Claude Code, `--setting-sources project`). `--bare` would also drop `CLAUDE.md`.
- **Grading.** Match file, a line window and a keyword set, and accept a severity one step off. On clean diffs fail on a critical or important finding, not on any finding. Ask for a fixed JSON block at the end of the report to make this deterministic, and note that this changes the prompt under test slightly.
- **Where it runs.** The agent sandbox hides harness credentials, so run the eval from a normal terminal.
- **Placement.** A new top-level folder for cases and runner needs an entry in the project structure standard, and the eval must stay out of `npm run verify`.

## Open questions and unverified points

- Terms for automated use of each subscription were not checked.
- If OpenCode is added later: it has no column in the harness guide's tier table, so which models stand for `light`, `standard` and `session` there?
- Cost per full run was not measured. One lens at 15 cases, 5 repeats and 3 tiers is 225 agent runs per harness.
- The installed OpenCode CLI does not start (`postinstall script was not run`), so its `run` behaviour was read from source only.
- Not verified: Codex hook disabling in `codex exec`; `$name` skill invocation in `codex exec`; whether headless OpenCode or Codex loads `AGENTS.md` and skills in an untrusted checkout.
- The `opencode.ai/docs/cli/` page as fetched lists no `run` flags, so the repository's docs source is cited instead.
- PyPI was unreachable, so release dates of Python tools are tag commit dates, and published package contents were not compared with the repositories.
- Maturity of mozg-eval, stream-eval and agent-skill-eval rests on their READMEs; their source was not reviewed.
- The size of the own runner is an estimate of a few hundred lines; its adapters will need upkeep as the three CLIs change.
