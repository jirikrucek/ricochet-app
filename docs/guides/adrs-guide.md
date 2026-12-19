# ADRs Guide

Use the `/author-adr` skill to decide whether a decision needs an ADR, and to write, edit or supersede one. It holds the tests, the template, the statuses and the rules for changing an ADR. This guide holds the conventions it takes from this repository.

## Files

ADRs live in `docs/adr/` as `ADRNNNN-kebab-case-slug.md` with sequential 4-digit numbers: `ADR0001-slug.md`, `ADR0002-slug.md`, etc. To number a new ADR, take the highest number in `docs/adr/` and add one.

## Terms

Use terms from the glossary, `glossary/business.md` or `glossary/technical.md`.

## ADR index

[`docs/adr/README.md`](../adr/README.md) lists every ADR with its status and decision. Update it in the same change whenever you add an ADR, change an ADR's decision or status, or edit something its **Decision** cell states, such as a renamed path.

The **Decision** column is what a reader picks ADRs by. For an `Accepted` ADR, write one sentence of under 30 words that states what the ADR decides and the area it governs. Leave the cell empty for every other status.
