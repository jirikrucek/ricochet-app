# Skills Guide

Every skill in `.agents/skills/`, by kind of task, to help pick one. The [Change Workflow](../../AGENTS.md#change-workflow) says which skills its steps run. A skill **Started by** `human` alone is _(human only)_; the [Rules](../../AGENTS.md#rules) say what that means for an agent. One **Started by** `agent` alone is one a human can't start.

## Documentation

| Task                  | Skill                             | Reach for it when                                                                                                         | Started by   | Origin                                                                                                  |
| --------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------- |
| Maintain the glossary | `/glossary`                       | you want terms taken from a doc or change into `glossary/`, or a doc brought in line with them; ask for the skill by name | human, agent | [intent-driven-dev/intent-driven-template](https://github.com/intent-driven-dev/intent-driven-template) |
| Record a decision     | `/architectural-decision-records` | you draft, review or update an ADR; the [ADRs Guide](adrs-guide.md) says when a decision needs one                        | human, agent | [intent-driven-dev/intent-driven-template](https://github.com/intent-driven-dev/intent-driven-template) |
| Draw C4 diagrams      | `/c4-diagrams`                    | you want to explain the existing architecture, or sketch a new system before its detailed design, in ASCII or Mermaid     | human, agent | [intent-driven-dev/intent-driven-template](https://github.com/intent-driven-dev/intent-driven-template) |
| Write Gherkin         | `/gherkin-authoring`              | you draft or review scenarios, such as those in a spec or in acceptance criteria                                          | human, agent | [intent-driven-dev/intent-driven-template](https://github.com/intent-driven-dev/intent-driven-template) |

## Research

| Task      | Skill        | Reach for it when                                                      | Started by   | Origin                                                    |
| --------- | ------------ | ---------------------------------------------------------------------- | ------------ | --------------------------------------------------------- |
| Research  | `/research`  | you need a cited answer from primary sources, saved as Markdown        | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills) |
| Prototype | `/prototype` | a design question is cheaper to answer with throwaway code than debate | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills) |
| Grilling  | `/grilling`  | you want a plan or decision stress-tested before you commit to it      | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills) |

## Specification

| Task                    | Skill                       | Reach for it when                                                                                                         | Started by   | Origin   |
| ----------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------ | -------- |
| Use OpenSpec            | `/openspec`                 | you have OpenSpec work and don't know which skill fits, want to know where a change stands, or want several steps at once | human, agent | OpenSpec |
| Explore                 | `/openspec-explore`         | an idea is still too fuzzy to name what changes                                                                           | human, agent | OpenSpec |
| Start a change          | `/openspec-new-change`      | you want to start a change and write its plan one artifact at a time                                                      | human, agent | OpenSpec |
| Write the next artifact | `/openspec-continue-change` | a change needs its next planning artifact                                                                                 | human, agent | OpenSpec |
| Write the whole plan    | `/openspec-ff-change`       | you want every planning artifact of a change in one pass                                                                  | human, agent | OpenSpec |
| Implement a change      | `/openspec-apply-change`    | a change's plan is ready and you want its tasks implemented                                                               | human, agent | OpenSpec |
| Revise a plan           | `/openspec-update-change`   | a change's plan turned out wrong, or a new decision has to go into it; it never edits code                                | human, agent | OpenSpec |
| Verify a change         | `/openspec-verify-change`   | you want the implementation checked against the change's artifacts                                                        | human, agent | OpenSpec |
| Find scope creep        | `/scope-creep`              | you verify a change and want every change in the branch's diff that no task, requirement or design decision asks for      | human, agent | repo-local |
| Sync specs              | `/openspec-sync-specs`      | you want a change's delta specs in the main specs while the change stays open                                             | human, agent | OpenSpec |
| Archive a change        | `/openspec-archive-change`  | an implemented change is finished: merge its delta specs and move it to the archive                                       | human, agent | OpenSpec |

## Development

| Task                       | Skill                       | Reach for it when                                                                                                                                                                                                           | Started by   | Origin                                                                |
| -------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------- |
| Check blast radius         | `/blast-radius`             | a diff you don't trust, such as a migration, an RLS policy or a shared `src/ui/` component: find what it breaks beyond the diff, proven by running code                                                                     | human        | [backnotprop/pstack](https://github.com/backnotprop/pstack)           |
| Write an issue             | `/issue`                    | you create an issue or rewrite its body                                                                                                                                                                                     | human, agent | repo-local                                                            |
| Write a PR body            | `/pr`                       | you write or rewrite a PR body                                                                                                                                                                                              | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills)             |
| Check code health          | `/code-health`              | you finished a slice of a change, or the whole branch before concluding it, and want it assessed for quality, simplicity and security; it runs `/code-review-and-quality`, `/code-simplification` and `/security-and-hardening` (only the first on a diff with no code); each can also run on its own | human, agent | repo-local                                                            |
| Check production readiness | `/production-readiness`     | a branch is about to become a PR and you want its observability and launch readiness assessed; it runs `/observability-and-instrumentation` and `/shipping-and-launch`, each of which can also run on its own               | human, agent | repo-local                                                            |
| Pin a fixed point          | `/pin-fixed-point`          | a skill assesses a branch's diff and needs the merge-base SHA of a fixed point, such as `origin/main`; `/code-health`, `/production-readiness` and `/scope-creep` load it                                                   | agent        | repo-local                                                            |
| Develop test-first         | `/tdd`                      | you want to build a feature or fix a bug test-first, in a red-green loop                                                                                                                                                    | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills)             |
| Design an interface        | `/api-and-interface-design` | you design or change an API, a module boundary, a type contract or a component's props                                                                                                                                      | human, agent | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) |
| Build UI                   | `/frontend-ui-engineering`  | you build or change a page, component or layout                                                                                                                                                                             | human, agent | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) |
| Design deep modules        | `/codebase-design`          | you shape a module's interface or decide where a seam goes, and want the deep-module vocabulary                                                                                                                             | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills)             |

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

## Technology

| Task                     | Skill                               | Reach for it when                                                                                                               | Started by   | Origin                                                            |
| ------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------- |
| Work with shadcn/ui      | `/shadcn`                           | a task adds, fixes, styles or composes shadcn/ui components; ask the agent for it in words                                      | agent        | [shadcn/ui](https://github.com/shadcn/ui)                         |
| Work with Supabase       | `/supabase`                         | a task touches a Supabase product, client library or the CLI, such as Auth, Realtime, a migration or an RLS policy              | human, agent | [supabase/agent-skills](https://github.com/supabase/agent-skills) |
| Apply Postgres practices | `/supabase-postgres-best-practices` | you write or change anything in the database, such as a table, a migration, an index or an RLS policy, or diagnose a slow query | human, agent | [supabase/agent-skills](https://github.com/supabase/agent-skills) |

## Harness

| Task                      | Skill                 | Reach for it when                                                                          | Started by   | Origin                                                      |
| ------------------------- | --------------------- | ------------------------------------------------------------------------------------------ | ------------ | ----------------------------------------------------------- |
| Hand-off                  | `/handoff`            | a long session should continue in a fresh agent                                            | human        | [mattpocock/skills](https://github.com/mattpocock/skills)   |
| Retrospective             | `/retro`              | a session is over and you want to improve skills, docs, or `AGENTS.md` for the next one    | human        | [mattpocock/skills](https://github.com/mattpocock/skills)   |
| Write for agents          | `/writing-for-agents` | you create or edit a skill, `AGENTS.md`, or any doc agents read                            | human, agent | [mattpocock/skills](https://github.com/mattpocock/skills)   |
| Correct repeated mistakes | `/correct`            | agents keep making the same mistake; make it impossible by design or a check, docs last    | human        | [backnotprop/pstack](https://github.com/backnotprop/pstack) |
| Sync the skills guide     | `/sync-skills-guide`  | a skill was added, renamed, removed or updated, or the docs check fails on this guide      | human, agent | repo-local                                                  |
