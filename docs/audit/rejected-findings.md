# Rejected Findings

`/codebase-audit` remembers across runs what it vetted and rejected. Each run reads this file before it audits and leaves out every finding listed here. This file changes only through a merged pull request, so a reviewer has approved every entry. A run proposes its changes in its own PR, whose body carries the run's record. To reconsider a finding, for example a `not now` one whose priority has grown, delete its row in a PR: the next run reports it again.

## Entries

One row per rejected finding:

- **Finding**: the problem, in one line.
- **Evidence**: the `file:line` locations it cites. Name a secret by its location and credential type, never its value.
- **Kind**: `by design` when the code is meant to work this way, or `not now` when the finding holds but isn't worth doing yet. A `by design` entry is a candidate for an ADR or a standard. Once an accepted ADR or a standard records the decision, the entry is removed.
- **Reason**: why it was rejected, in one line.
- **Judged at**: the short commit the finding was vetted at. When the cited code changes after that commit, the next run vets the finding again.

| Finding | Evidence | Kind | Reason | Judged at |
| ------- | -------- | ---- | ------ | --------- |
