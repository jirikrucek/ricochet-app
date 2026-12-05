# Skills Guide

How to pick a skill for a task beside the [Change Workflow](../../AGENTS.md#change-workflow). Skills marked _(human only)_ start only when a human types the slash command: an agent that reaches one names the command to the user and waits.

## Development

| Task                     | Skill                                                                      | Reach for it when                                                                                                                                       |
| ------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Check blast radius       | `/blast-radius` _(human only)_                                             | a diff you don't trust, such as a migration, an RLS policy or a shared `src/ui/` component: find what it breaks beyond the diff, proven by running code |


## Maintenance

| Task                     | Skill                                                                      | Reach for it when                                                                                                                                       |
| ------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Diagnose a bug           | `/diagnosing-bugs`                                                         | something is broken, failing, or got slower and the cause is unclear                                                                                    |
| Optimize performance     | `/performance-optimization`                                                | a page or query misses a performance target (Core Web Vitals, a budget in the spec); measure first                                                      |
| Improve architecture     | `/improve-codebase-architecture` _(human only)_                            | you want a visual report of which modules are worth deepening first                                                                                     |
| Codebase audit           | `/codebase-audit` _(human only)_                                           | you want to sweep the whole codebase for what is worth doing next, across every category at once, and turn the vetted findings you pick into issues     |
| Standards and ADRs audit | `/standards-and-adrs-audit` _(human only)_                                 | you want to audit the code against the standards and accepted ADRs, fix the approved violations, and commit                                             |
| Validate docs            | `/validate-adrs`, `/validate-guides`, `/validate-standards` _(human only)_ | you changed `docs/adr/`, `docs/guides/`, or `docs/standards/`, or want to check they still hold                                                         |

## Research

| Task      | Skill               | Reach for it when                                                      |
| --------- | ------------------- | ---------------------------------------------------------------------- |
| Explore   | `/openspec-explore` | an idea is still too fuzzy to name what changes                        |
| Research  | `/research`         | you need a cited answer from primary sources, saved as Markdown        |
| Prototype | `/prototype`        | a design question is cheaper to answer with throwaway code than debate |
| Grilling  | `/grilling`         | you want a plan or decision stress-tested before you commit to it      |

## Sessions and Harness

| Task                      | Skill                     | Reach for it when                                                                          |
| ------------------------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| Hand-off                  | `/handoff` _(human only)_ | a long session should continue in a fresh agent                                            |
| Retrospective             | `/retro` _(human only)_   | a session is over and you want to improve skills, docs, or `AGENTS.md` for the next one    |
| Write for agents          | `/writing-for-agents`     | you create or edit a skill, `AGENTS.md`, or any doc agents read                            |
| Correct repeated mistakes | `/correct` _(human only)_ | agents keep making the same mistake; turn each repeated correction into a check that fails |
