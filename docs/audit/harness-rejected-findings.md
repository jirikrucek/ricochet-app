# Harness Rejected Findings

`/audit-harness` remembers across runs what it vetted and rejected. Each run reads this file before it vets its findings and leaves out every finding listed here. How the file is kept, and the meaning of each column, are as in [`codebase-rejected-findings.md`](codebase-rejected-findings.md), with two differences: **Evidence** cites harness files, and a row holds only counts and the names of this repository's files, skills and settings, as `/audit-harness` says, never a quoted prompt, log line or path outside the repository.

## Entries

| Finding | Evidence | Kind | Reason | Judged at |
| --- | --- | --- | --- | --- |
