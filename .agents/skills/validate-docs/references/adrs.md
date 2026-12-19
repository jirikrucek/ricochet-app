# ADRs

An ADR in `docs/adr/` records an architectural decision and why it was made. Each must be **sound**.

An ADR is a **record**: the `/author-adr` skill allows only an in-place edit that keeps the decision, or a new ADR that supersedes it. Every fix you propose takes one of those two forms.

## Gather

Gather the sources of truth: every file in `docs/adr/`, `/author-adr` (its `SKILL.md` and `template.md`) and `docs/guides/adrs-guide.md`, the rules the checks apply, `AGENTS.md`, `docs/standards/`, `glossary/`, the git history of each ADR (`git log --follow -p`), and the code, config and dependencies each accepted ADR names. Done when every path, package, folder, tool and enforcement mechanism an accepted ADR names has been opened or looked up.

## Checks

Accepted and proposed ADRs get every check. Superseded and deprecated ADRs are history: check them for **Lifecycle** and resolving links only.

- **Qualifies**: the decision passes the three tests of `/author-adr`. A rule every change follows with no trade-off behind it belongs in `docs/standards/`.
- **One decision**: the ADR records one decision. A bundle is a finding even when each part qualifies.
- **Rationale**: the context names the forces that drove the decision, the alternatives were real options with stated reasons for rejection, and the consequences include the negatives.
- **Lifecycle**: the `Status` line matches the index in `docs/adr/README.md`, and every ADR is in the index. Each `Accepted` row's **Decision** cell agrees with its ADR and follows the [ADR index](../../../../docs/guides/adrs-guide.md#adr-index) rules. Every other row's **Decision** cell is empty. A supersession links both ways (`Superseded by ADR NNNN` and `Supersedes: ADR NNNN`). A superseded ADR's body is unchanged since supersession, except its `Status` and `Updated` lines. A superseding ADR stands on its own: a reader never needs the old ADR to know what applies. `Updated` is bumped on every in-place edit after creation.
- **Currency**: each fact an accepted ADR states matches the codebase today: paths, folder names, packages, tools, enforcement. A renamed path is a wording fix. A decision the code no longer follows is either a superseded decision or a code bug, and the user decides which.
- **Agreement**: no conflict with another accepted ADR, a standard, or `AGENTS.md`. Terms match `glossary/`. Every cross-reference link resolves.
- **Source of truth**: the ADR holds the decision and its why; the rules every change follows live in a standard, and the ADR points to it. A rule restated in both places is a copy that drifts.
- **Coverage**: a decision the codebase clearly embodies (a lock-in technology, a boundary, a deliberate departure from the obvious path) that passes **Qualifies** and no accepted ADR records is a candidate for a new ADR.

## Fixes

Fix unambiguous findings in place, including broken links, renamed paths, glossary terms, index mismatches (including mismatched **Decision** cells), and status-link mismatches. Bump `Updated` on any ADR you edit. Report findings against an older ADR's form (**One decision**, **Rationale**) without rewriting it; that ADR is rewritten only when its decision changes.

Ask the user, with a recommendation, about every item that supersedes or deprecates an ADR, moves a decision into a standard, adds an ADR for a **Coverage** candidate, or needs a code change to follow an ADR. Write a new or superseding ADR with the `author-adr` skill, and update the index in the same change.
