---
name: assess-code-health
description: "Assess the code health of the work so far through three lenses (quality, simplicity, security), run in parallel sub-agents. Use at the end of each slice while implementing a change, on the whole branch before concluding it, and on the changes since a previous run."
argument-hint: "[fixed point] [Focus: <what to look for>]"
---

Assess the diff between `HEAD` and a fixed point through three **lenses** by passing the user's arguments to `/assess-through-lenses`, which works from the lens table below.

| Lens | Skill | Tier |
| --- | --- | --- |
| Quality | `code-review-and-quality` | `standard` |
| Simplicity | `code-simplification` | `standard` |
| Security | `security-and-hardening` | `session` |

A diff with **no code** gets only the quality lens: the simplicity and security lenses have nothing to assess in prose, and each section says in one line that the lens was skipped because the diff has no code. The diff has no code when the project's agent instructions name every changed file as prose; when they name no files as prose, every file is code. A diff that the project's agent instructions name as one that gets only the quality lens, such as a repeat run on a change with no logic, gets the same treatment, and each section says in one line that the lens was skipped for that reason.

On a diff with code, run the **fast checks** that the project's agent instructions name after step 1 of `/assess-through-lenses` and before its step 2 dispatches any reviewer, on every run, including one that assesses only the changes since a previous run. When a check fails, fix and commit the failure, run the checks again until they pass, then capture step 1's diff, new files and commits again from the same **base** SHA, so the reviewers get the fixed diff. Resolving the fixed point again would move a base taken from `HEAD` past the commit and leave the work unreviewed. When the instructions name no fast checks, go straight to step 2.
