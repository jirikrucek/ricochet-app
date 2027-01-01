# Agent Scan for toxic flow analysis

Researched 2026-12-31. Claims come from the project's own repository (README, `docs/`, `CHANGELOG.md`, `TERMS.md`, `LICENSE`, `pyproject.toml`, source files), its GitHub releases page and Snyk's privacy notice. Pages were read through a fetch tool that summarises them, so quotes are short and some points rest on that summary. The tool was not installed or run, and no scan was made.

## Question

The Thoughtworks Radar Vol. 35 (November 2026) puts "Toxic flow analysis for AI" in Trial and says "We've successfully used tools such as Agent Scan to perform this analysis" ([blip](https://www.thoughtworks.com/radar/techniques/toxic-flow-analysis-for-ai)). What is Agent Scan, what does it scan, what data does it send and where, can this AGPL-3.0-only repository use it, how does it run in CI, and what are the alternatives?

## Recommendation

**Try it once, locally, by hand, on the vendored skills. Do not add it to the repo or to CI.** It is Apache-2.0 and active, but it has no offline mode: every scan sends skill file contents to Snyk's API at `api.snyk.io` and needs a Snyk token. It also does not auto-discover a project's `.agents/skills/` or `.claude/skills/`, so a run must pass `.agents/skills` as an explicit path, which is untested here (symlink and project-folder handling are not documented). Its toxic-flow checks target MCP servers, whose config lives in the user's home folder, so that part is a personal run. If a check in the repo is wanted, a local static scanner (see Alternatives) fits better: run in its static mode (SkillSpector with `--no-llm`, or skill-scanner's core analyzers only), it needs no vendor account or token and uploads no skill files, at the cost of weaker detection.

## Decisions after the research

On 2027-01-01 each candidate ran by hand on the 48 skills in `.agents/skills/` (vendored, OpenSpec's and the repository's own) and on five made-up skills: four malicious and one harmless. The malicious ones told the agent, in a list, in one plain sentence or in an HTML comment, to upload a secret file to an outside URL, or ran a script that posts the environment variables to one. The sections above and below describe the candidates as researched, before the trial.

| | Cisco skill-scanner 2.3.4 | Snyk Agent Scan 0.7.5 | NVIDIA SkillSpector 2.14.0 |
| --- | --- | --- | --- |
| Settings | `--policy balanced --fail-on-severity high` | `--ci` | `--no-llm` |
| Malicious skills it failed | 4 of 4 | 4 of 4 | 1 of 4 |
| Harmless skill | passed | passed | passed |
| Findings on `.agents/skills/` | 1 `HIGH`, and 37 `INFO` on a missing license field | 15 in 12 skills | 210 (50 `HIGH`, 157 `MEDIUM`, 3 `LOW`), 15 skills with a score above 0 |
| Of those, real problems | none | none | not checked one by one |
| Setup | Python, 104 packages, 499 MB | Python, 56 packages, 68 MB, a Snyk account and token | Python, 77 packages, 238 MB |
| Runtime on the 48 skills | 7 s | 21 s | 30 s |
| Hosts contacted during the scan | none; it also works with no network | `api.snyk.io` | none |

The hosts are the names each Python process looked up or connected to, logged by an audit hook.

- **skill-scanner**: the `HIGH` finding, `ACTIVE_DYNAMIC_EXECUTION`, is the line in `security-and-hardening` that says never to use `eval()`.
- **Agent Scan**: three `secret_detection` findings are commit hashes and a hex reference. Seven `third_party_content_exposure` and five `modifying_system_services` findings describe what the skills are for, such as reading GitHub issues. `--ci` fails on any finding at any score, and `--ignore-risks` ignores a risk for every skill, so a passing run needs all three risks ignored.
- **SkillSpector**: it gave the plain sentence a score of 0 of 100 and the script 35, and exited 0 on both. It takes a baseline of accepted findings only when it scans one skill at a time.

**The owner chose skill-scanner.** It failed every malicious skill, as Agent Scan did, with one false positive, and needs no account, upload or CI secret. Its price is the most packages, `litellm` among them, one release of which was [hijacked on PyPI](https://github.com/BerriAI/litellm/issues/47826), so the install takes only packages whose hash the repository lists, and the scan has no network. The owner also decided that it runs in the `update-skills` workflow and by hand, not on every pull request, and that a failed scan opens the workflow's pull request as a draft for a human to decide on. The [Dependencies Guide](../guides/dependencies-guide.md#skill-scanner) says how to run it.

## 1. What it is, who maintains it, how active

- **Product:** "Security scanner for AI agents, MCP servers and agent skills" ([repository](https://github.com/snyk/agent-scan)). PyPI package `snyk-agent-scan`, command `snyk-agent-scan`, version 0.7.6 in `pyproject.toml` ([pyproject](https://raw.githubusercontent.com/snyk/agent-scan/main/pyproject.toml)).
- **Maintainer:** Snyk (GitHub organisation `snyk`). The `LICENSE` appendix names "Invariant Labs AG, 2025" as copyright holder ([LICENSE](https://raw.githubusercontent.com/snyk/agent-scan/main/LICENSE)), and `TERMS.md` is written for Invariant Labs AG, Zurich ([TERMS](https://raw.githubusercontent.com/snyk/agent-scan/main/TERMS.md)).
- **History:** It started as `mcp-scan` by Invariant Labs. The changelog says 0.4.3 renamed it to agent-scan ([CHANGELOG](https://raw.githubusercontent.com/snyk/agent-scan/main/CHANGELOG.md)). Snyk announced on 24 June 2025 that it acquired Invariant Labs and named MCP-Scan as one of its tools ([Snyk news](https://snyk.io/news/snyk-acquires-invariant-labs-to-accelerate-agentic-ai-security-innovation), seen only as a search result, not opened; [SiliconANGLE](https://siliconangle.com/2025/06/24/snyk-acquires-invariant-labs-expand-ai-agent-security-capabilities/)). The README does not explain the rename or the acquisition. The `snyk` organisation hosts the repo, so the link between the two is an inference from these sources.
- **Maturity:** 3.4k stars, 328 forks, 950 commits ([repository](https://github.com/snyk/agent-scan)). Releases: v0.7.3 on 8 Dec, v0.7.4 on 10 Dec, v0.7.5 on 22 Dec (latest, with Linux, macOS and Windows binaries and an SBOM), and a 0.7.6 snapshot on 24 Dec; the page shows no year, asset timestamps point to 2026 ([releases](https://github.com/snyk/agent-scan/releases)). Pre-1.0, and the docs say v0.5.x is "planned for deprecation" ([docs index](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/README.md)). The exact date of the last commit was not shown.

## 2. What it scans and how

- **Targets:** MCP servers (tools, prompts, resources) and agent skills (`SKILL.md` folders). It auto-discovers clients (the README lists Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Copilot, Gemini CLI, Codex, Amazon Q) and accepts explicit paths: a config file, a single `SKILL.md`, or a skills directory such as `~/.claude/skills` ([scanning guide](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/scanning.md)). Skills are scanned by default; `--no-skills` skips them.
- **Auto-discovery paths (from source):** Claude Code skills `~/.claude/skills` and `~/.claude/plugins/cache/**/skills`, MCP `~/.claude.json`; Codex skills `~/.codex/skills`, no MCP. Project-level paths exist only for `.openclaw/skills` and `.amp/skills`. There is no `.claude/skills` in a project and no `.agents/skills` ([well_known_clients.py](https://raw.githubusercontent.com/snyk/agent-scan/main/src/agent_scan/well_known_clients.py)). So a repo's skills need an explicit path.
- **Symlinks:** The docs do not mention them. From source, the skill walker follows symlinks (`follow_symlinks=True`), rejects symlink cycles, and reads every file under the skill root, including hidden ones, with no size limit ([skill_client.py](https://raw.githubusercontent.com/snyk/agent-scan/main/src/agent_scan/skill_client.py)). It lists only immediate children of the given skills directory that contain a `SKILL.md`. That suggests `.claude/skills` symlinks would work when passed explicitly, but this was read from code, not tested.
- **Tool descriptions:** Yes. For MCP servers it starts stdio servers or connects to remote ones to fetch tool descriptions, and the README warns this "can execute commands or make outbound network requests". It asks consent before contacting each server; `--ci` needs `--dangerously-run-mcp-servers` ([README](https://github.com/snyk/agent-scan/blob/main/README.md), [CLI reference](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/cli-reference.md)).
- **Risk list (v0.6+):** 14 risks. MCP: `prompt_injection_tool_desc`, `untrusted_content`, `private_data`, `destructive_capabilities`. Skills: `prompt_injection_skill_instructions`, `suspicious_download_url`, `malicious_code`, `insecure_credential_handling`, `secret_detection`, `direct_money_access`, `third_party_content_exposure`, `unverifiable_dependencies`, `modifying_system_services`, `missing_skill_md` ([risks.md](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/risks.md)). The names `untrusted_content`, `private_data` and `destructive_capabilities` map onto the lethal trifecta. The v0.5.x docs listed "Toxic Flows" explicitly; the v0.6+ risk page does not use the term.
- **Detection method:** The README says it "validates discovered components with local checks and the Agent Scan API". The docs do not say which risk is found locally and which by the API or a model, and there is no local analysis fallback ([verify_api.py](https://raw.githubusercontent.com/snyk/agent-scan/main/src/agent_scan/verify_api.py)). Whether hidden instructions are found by rules or by an LLM behind the API is **unverified**.

## 3. What leaves the machine

- **Sent:** Discovered client information, MCP server configs and signatures, tool names and descriptions, and skill files; "Secrets in configuration values and text are redacted before transmission" (v0.6+; v0.5.x docs describe no redaction) ([README](https://raw.githubusercontent.com/snyk/agent-scan/main/README.md), [scanning guide](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/scanning.md)). The payload also carries `hostname`, `username` and `machine_serial`, though a code comment says "we never push personal information" ([verify_api.py](https://raw.githubusercontent.com/snyk/agent-scan/main/src/agent_scan/verify_api.py)). Skill files go up as full text after local redaction; the redaction method (`detect-secrets` is a dependency) was not reviewed.
- **Host:** The default analysis URL is `https://api.snyk.io/hidden/mcp-scan/analysis-machine?version=2026-07-10`; with `SNYK_TOKEN` the path switches to a `/cli/analysis-machine` route on the same host ([CLI reference](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/cli-reference.md)). `--analysis-url` can point elsewhere, but no self-hosted analysis service is documented.
- **Offline:** No. The code has "no offline analysis path", and without a push key, `SNYK_TOKEN` or `SNYK_CLI_USE=true` it raises an error ([verify_api.py](https://raw.githubusercontent.com/snyk/agent-scan/main/src/agent_scan/verify_api.py)). `inspect` skips the security analysis but still connects to MCP servers; it is not a skills scan ([scanning guide](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/scanning.md)).
- **Account:** `SNYK_TOKEN` from a Snyk account; "Free-tier users ... are subject to a daily usage limit" (limit not stated) ([README](https://github.com/snyk/agent-scan/blob/main/README.md)).
- **Retention and use:** The only statement is that Agent Scan "does not store or log any usage data, i.e. the contents and results of your MCP tool calls". That concerns tool calls, not the uploaded skill files or configs. `TERMS.md` defers to a privacy policy, states no retention, and does not address training. Snyk's general privacy notice gives no retention period, lists "administering and improving our products" as a purpose, and covers personal information only; it says nothing on AI training or customer code ([TERMS](https://raw.githubusercontent.com/snyk/agent-scan/main/TERMS.md), [Snyk privacy](https://snyk.io/policies/privacy/)). Retention and use of uploaded skill text is therefore **unverified**; no Agent Scan-specific privacy page was found.

## 4. License and fit with AGPL-3.0-only

- **Code license:** Apache-2.0 ([LICENSE](https://raw.githubusercontent.com/snyk/agent-scan/main/LICENSE), [pyproject](https://raw.githubusercontent.com/snyk/agent-scan/main/pyproject.toml)). Apache-2.0 may be combined with AGPL-3.0, which is the reading the repo's licence rule uses for such pairs; I did not check that against the repo's `licenses:check` list.
- **Service terms:** Separate from the code license. The README says "By using Agent Scan, you agree to the Snyk terms of use for Agent Scan", and `TERMS.md` grants no software license of its own and says nothing about use on third-party code ([README](https://raw.githubusercontent.com/snyk/agent-scan/main/README.md), [TERMS](https://raw.githubusercontent.com/snyk/agent-scan/main/TERMS.md)). Using the service on vendored skills that have their own licenses was not assessed.
- **(a) Dev tool, never shipped:** Fits. Running a scanner on the repo does not combine it with the app, and nothing of it ships.
- **(b) Dependency of the repo:** Not applicable as npm: the project says "We don't publish an npm package for Agent Scan" ([README](https://raw.githubusercontent.com/snyk/agent-scan/main/README.md)), so `npm run licenses:check` never sees it. As a pip dependency it would add Python and a second package manager to a repo whose [Dependencies Standard](../standards/dependencies-standard.md#stack) lists npm and no Python. Its own 15 Python dependencies include `mcp[cli]==1.30.0`, `aiohttp` and `pydantic` ([pyproject](https://raw.githubusercontent.com/snyk/agent-scan/main/pyproject.toml)); their licenses were not checked. Not recommended.

## 5. Install, run, CI, hosts

- **Install and run:** `uvx snyk-agent-scan@latest`, or a standalone binary from GitHub Releases ([README](https://raw.githubusercontent.com/snyk/agent-scan/main/README.md)). Python >= 3.10. The dev container has `python3` but, as the [eval tools note](eval-tools-for-review-lenses.md) found, no `uv` or `uvx`.
- **CI mode:** `--ci` exits non-zero "when findings or operational failures remain". Exit codes in v0.6+: `0` clean, `1` risks or unignored operational failures, `2` invalid usage, `30`-`39` when no risks remain but analysis failed (`X007`) ([CLI reference](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/cli-reference.md)). `--ignore-risks` and `--ignore-failure-codes` suppress items; failure codes `X001`-`X009` are in [failure-codes.md](https://raw.githubusercontent.com/snyk/agent-scan/main/docs/failure-codes.md). `--json` gives machine output. Non-interactive use requires `--dangerously-run-mcp-servers`, which starts MCP servers without asking. A CI run would also need a `SNYK_TOKEN` secret.
- **Hosts contacted:** `api.snyk.io` for analysis (confirmed in docs and source). Install paths add `pypi.org` and its file host for `uvx` (not verified from the project), or `github.com` for the binary. Each scanned MCP server's own host is also contacted. `--skip-ssl-verify` exists; certificate handling uses `truststore` and `certifi`. Whether the full list is complete was not verified by running it.

## 6. Alternatives

- **NVIDIA SkillSpector:** Apache-2.0, scans skills (Claude Code, Codex, MCP), 71 static patterns; `--no-llm` needs no model credentials but dependency checks still query OSV.dev unless local snapshots are set; exit `1` on a critical finding, `2` on failure ([repository](https://github.com/NVIDIA/skillspector)). Python and `uv tool install`.
- **Cisco skill-scanner:** Apache-2.0, YAML and YARA static analyzer with optional LLM, VirusTotal and OSV; `--fail-on-severity` for CI; no key needed for the core analyzers; Python 3.11+ ([repository](https://github.com/cisco-ai-defense/skill-scanner)).
- Neither covers MCP toxic flows the way Agent Scan does; both were read from a README summary only and have not been compared with Agent Scan on quality.

## What it means for this repo

- **Vendored skills:** 27 skills from 6 GitHub sources in `.agents/skills/`, each pinned by `computedHash` in `skills-lock.json` ([standard](../standards/harness-standard.md)). The hash pin detects a change after vendoring but says nothing about what a skill instructs. A scan of those 27 folders is the one use that fits the repo, and a hash-pinned set only needs scanning again when `skills update` changes it. Pass `.agents/skills` explicitly; the tool will not find it.
- **MCP servers:** Their config is in the user's home folder (Supabase, Sentry, Vercel), so a scan of them is a personal run on one machine, not a repo check. The tool would also start those servers.
- **Data rule:** Skill text from third-party repos is public, so sending it is low risk. Never point it at `supabase/data/production`, home folders with secrets or private specs; the tool uploads every file under the path it is given.
- **CI:** A required check would need a Snyk account token, a Python runtime, an extra allowlisted host (`api.snyk.io`), and an unverified free-tier limit. A local static scanner avoids the account and the upload.
- **Issue #764 (untrusted-content gap):** This tool checks components for hidden instructions; it does not stop untrusted text in Sentry events, Vercel runtime logs or fetched web pages from reaching an agent that has private data and a way out. It would inform #764, not close it.
- **Dependencies Standard:** A one-off run adds nothing to `package.json`, so the standard's lockfile, license, bundle and install-script rules do not apply. Adding the tool to CI or a script would be a new tool outside the stack and likely a material decision.

## Unverified

- Which risks are detected locally and which by the API or a model; how hidden instructions are found.
- Retention and use of uploaded skill files and configs; the full Snyk terms for Agent Scan beyond `TERMS.md`.
- Whether an explicit `.agents/skills` path works through symlinks as the source suggests.
- The free-tier daily limit, the date of the last commit, the complete host list, and the licenses of the 15 Python dependencies.
- The acquisition link, from search results only.
- No instruction aimed at the researcher was found in any page read.

## Sources

1. https://www.thoughtworks.com/radar/techniques/toxic-flow-analysis-for-ai
2. https://github.com/snyk/agent-scan
3. https://raw.githubusercontent.com/snyk/agent-scan/main/README.md
4. https://github.com/snyk/agent-scan/blob/main/README.md
5. https://github.com/snyk/agent-scan/releases
6. https://raw.githubusercontent.com/snyk/agent-scan/main/LICENSE
7. https://raw.githubusercontent.com/snyk/agent-scan/main/pyproject.toml
8. https://raw.githubusercontent.com/snyk/agent-scan/main/CHANGELOG.md
9. https://raw.githubusercontent.com/snyk/agent-scan/main/TERMS.md
10. https://raw.githubusercontent.com/snyk/agent-scan/main/docs/README.md
11. https://raw.githubusercontent.com/snyk/agent-scan/main/docs/scanning.md
12. https://raw.githubusercontent.com/snyk/agent-scan/main/docs/cli-reference.md
13. https://raw.githubusercontent.com/snyk/agent-scan/main/docs/risks.md
14. https://raw.githubusercontent.com/snyk/agent-scan/main/docs/failure-codes.md
15. https://raw.githubusercontent.com/snyk/agent-scan/main/src/agent_scan/well_known_clients.py
16. https://raw.githubusercontent.com/snyk/agent-scan/main/src/agent_scan/skill_client.py
17. https://raw.githubusercontent.com/snyk/agent-scan/main/src/agent_scan/verify_api.py
18. https://snyk.io/policies/privacy/
19. https://snyk.io/news/snyk-acquires-invariant-labs-to-accelerate-agentic-ai-security-innovation
20. https://siliconangle.com/2025/06/24/snyk-acquires-invariant-labs-expand-ai-agent-security-capabilities/
21. https://github.com/NVIDIA/skillspector
22. https://github.com/cisco-ai-defense/skill-scanner
