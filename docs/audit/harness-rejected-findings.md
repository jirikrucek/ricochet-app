# Harness Rejected Findings

`/harness-audit` remembers across runs what it vetted and rejected. Each run reads this file before it vets its findings and leaves out every finding listed here. This file changes only through a merged pull request, so a reviewer has approved every entry. A run proposes its changes in its own PR. To reconsider a finding, for example a `not now` one whose priority has grown, delete its row in a PR: the next run reports it again.

## Entries

One row per rejected finding, in the format of [`rejected-findings.md`](rejected-findings.md#entries), with the harness files as **Evidence**:

- **Finding**: the problem, in one line.
- **Evidence**: the `file:line` locations it cites, which are harness files. Only counts and names of this repository's files, skills and settings go in a row, as `/harness-audit` says, never a quoted prompt, log line or path outside the repository.
- **Kind**: `by design` when the harness is meant to work this way, or `not now` when the finding holds but isn't worth doing yet. A `by design` entry is a candidate for an ADR or a standard. Once an accepted ADR or a standard records the decision, the entry is removed.
- **Reason**: why it was rejected, in one line.
- **Judged at**: the short commit the finding was vetted at. When a harness file its **Evidence** cites changes after that commit, the next run vets the finding again.

| Finding | Evidence | Kind | Reason | Judged at |
| --- | --- | --- | --- | --- |
