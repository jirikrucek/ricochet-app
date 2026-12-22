---
name: assess-production-readiness
description: "Assess the production readiness of the current branch through two lenses (observability, launch), run in parallel sub-agents. Use before opening a pull request, and on the changes since a previous run."
argument-hint: "[fixed point] [Focus: <what to look for>]"
---

Assess the diff between `HEAD` and a fixed point through two **lenses**: load `/assess-through-lenses`, which reads the lens table below and the user's arguments.

| Lens          | Skill                               | Tier       |
| ------------- | ----------------------------------- | ---------- |
| Observability | `observability-and-instrumentation` | `standard` |
| Launch        | `shipping-and-launch`               | `standard` |
