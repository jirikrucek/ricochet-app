# Harness Rejected Findings

`/audit-harness` remembers across runs what it vetted and rejected. Each run reads this file before it vets its findings and leaves out every finding listed here. How the file is kept, and the meaning of each column, are as in [`codebase-rejected-findings.md`](codebase-rejected-findings.md), with two differences: **Evidence** cites harness files, and a row holds only counts and the names of this repository's files, skills and settings, as `/audit-harness` says, never a quoted prompt, log line or path outside the repository.

## Entries

| Finding | Evidence | Kind | Reason | Judged at |
| --- | --- | --- | --- | --- |
| `Explore` sub-agents that only search ran on Sonnet and Opus instead of the `light` tier | `docs/guides/harness-guide.md:13` | not now | All 5 dispatches, 12.2M tokens, came from one session, so no pattern across sessions shows yet | `9982154` |
| 14 skills agents can see had no agent invocation in the window, 3,072 bytes of descriptions | `.agents/skills/performance-optimization/SKILL.md`, `.agents/skills/openspec/SKILL.md`, `.agents/skills/openspec-explore/SKILL.md`, `.agents/skills/codebase-design/SKILL.md`, `.agents/skills/openspec-continue-change/SKILL.md`, `.agents/skills/research/SKILL.md`, `.agents/skills/gherkin-authoring/SKILL.md`, `.agents/skills/prototype/SKILL.md`, `.agents/skills/c4-diagrams/SKILL.md`, `.agents/skills/diagnosing-bugs/SKILL.md`, `.agents/skills/grilling/SKILL.md`, `.agents/skills/tdd/SKILL.md`, `.agents/skills/glossary/SKILL.md`, `.agents/skills/write-adr/SKILL.md` | not now | The logs reached back only 16 days, the skills are situational and several are named by `AGENTS.md` triggers or Change Workflow steps; about 770 tokens per session | `9982154` |
