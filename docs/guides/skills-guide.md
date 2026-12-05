# Skills Guide

How to pick a skill for a task beside the [Change Workflow](../../AGENTS.md#change-workflow). A skill **Started by** `human` is _(human only)_: it runs when a human types its slash command, and the [Rules](../../AGENTS.md#rules) say what an agent does with it.

## Development

| Task               | Skill           | Reach for it when                                                                                                                                       | Started by | Origin                                                      |
| ------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------- |
| Check blast radius | `/blast-radius` | a diff you don't trust, such as a migration, an RLS policy or a shared `src/ui/` component: find what it breaks beyond the diff, proven by running code | human      | [backnotprop/pstack](https://github.com/backnotprop/pstack) |

## Maintenance

| Task                     | Skill                            | Reach for it when                                                                                                                                   | Started by   | Origin                                                                |
| ------------------------ | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------- |
| Diagnose a bug           | `/diagnosing-bugs`               | something is broken, failing, or got slower and the cause is unclear                                                                                | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills)             |
| Optimize performance     | `/performance-optimization`      | a page or query misses a performance target (Core Web Vitals, a budget in the spec); measure first                                                  | human, agent | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) |
| Improve architecture     | `/improve-codebase-architecture` | you want a visual report of which modules are worth deepening first                                                                                 | human        | [mattpocock/skills](https://github.com/mattpocock/skills)             |
| Codebase audit           | `/codebase-audit`                | you want to sweep the whole codebase for what is worth doing next, across every category at once, and turn the vetted findings you pick into issues | human        | repo-local                                                            |
| Standards and ADRs audit | `/standards-and-adrs-audit`      | you want to audit the code against the standards and accepted ADRs, fix the approved violations, and commit                                         | human        | repo-local                                                            |
| Validate ADRs            | `/validate-adrs`                 | you changed `docs/adr/`, or want to check the ADRs are still sound                                                                                  | human        | repo-local                                                            |
| Validate guides          | `/validate-guides`               | you changed `docs/guides/`, or want to check the guides still work as written                                                                       | human        | repo-local                                                            |
| Validate standards       | `/validate-standards`            | you changed `docs/standards/`, or want to check the standards are still sound                                                                       | human        | repo-local                                                            |

## Research

| Task      | Skill               | Reach for it when                                                      | Started by   | Origin                                                    |
| --------- | ------------------- | ---------------------------------------------------------------------- | ------------ | --------------------------------------------------------- |
| Explore   | `/openspec-explore` | an idea is still too fuzzy to name what changes                        | human, agent | OpenSpec                                                  |
| Research  | `/research`         | you need a cited answer from primary sources, saved as Markdown        | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills) |
| Prototype | `/prototype`        | a design question is cheaper to answer with throwaway code than debate | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills) |
| Grilling  | `/grilling`         | you want a plan or decision stress-tested before you commit to it      | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills) |

## Sessions and Harness

| Task                      | Skill                 | Reach for it when                                                                          | Started by   | Origin                                                      |
| ------------------------- | --------------------- | ------------------------------------------------------------------------------------------ | ------------ | ----------------------------------------------------------- |
| Hand-off                  | `/handoff`            | a long session should continue in a fresh agent                                            | human        | [mattpocock/skills](https://github.com/mattpocock/skills)   |
| Retrospective             | `/retro`              | a session is over and you want to improve skills, docs, or `AGENTS.md` for the next one    | human        | [mattpocock/skills](https://github.com/mattpocock/skills)   |
| Write for agents          | `/writing-for-agents` | you create or edit a skill, `AGENTS.md`, or any doc agents read                            | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills)   |
| Correct repeated mistakes | `/correct`            | agents keep making the same mistake; turn each repeated correction into a check that fails | human        | [backnotprop/pstack](https://github.com/backnotprop/pstack) |
