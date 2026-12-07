# ADR 0035: Keep One App Package and Isolate CI Tools

- Status: Accepted
- Created: 2026-12-07
- Updated: 2026-12-07
- Supersedes: ADR 0023

## Context

The app has one frontend surface. Its earlier shared npm workspace contained only a placeholder, and the workspace split added build and configuration overhead without a second consumer. The OpenCode review workflow has a different dependency lifecycle from the app. It needs a pinned, independently reproducible install outside the checkout that the reviewer reads.

## Decision

Keep the app in one root npm package with one `src/` and no npm workspaces. Code shared between modules lives in `src/shared/` under [ADR 0016](ADR0016-modules-own-their-code-by-default.md). The [Project Structure Standard](../standards/project-structure-standard.md) defines the folder layout. ESLint enforces folder boundaries under [ADR 0024](ADR0024-folder-boundaries-are-enforced-by-eslint.md), and [ADR 0025](ADR0025-type-check-app-and-node-code-with-separate-configs.md) defines the TypeScript split.

A CI tool may have an isolated npm manifest and lockfile when its install is independent of the app. The OpenCode review workflow copies both files to its runner temporary directory and runs `npm ci` there. See the [GitHub Automation Guide](../guides/github-automation-guide.md#opencode-review).

## Alternatives Considered

- Split the app and shared code into workspaces. The app has one consumer, so the workspace would add overhead without supplying a needed boundary.
- Add OpenCode to the root development dependencies. That would couple normal app installs and lockfile updates to a tool used only by the review job.

## Consequences

- Local app development has one install and one build. The CI tool has its own pinned dependency updates and installation.
- An additional product surface would need its own decision about how to share contracts.
