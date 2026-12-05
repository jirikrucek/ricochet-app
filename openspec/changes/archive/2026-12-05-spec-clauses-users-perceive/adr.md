# ADR Review Manifest

- Status: completed
- Review date: 2026-12-05

## Review Summary

ADR review completed for this change. No major durable architectural decisions were introduced and no new repository-level ADR files were created. The change moves three proofs between test levels, as the Testing Standard already says, and changes no app code.

## In-Force ADRs Reviewed

- ADR 0009: E2E Tests Do Not Use Pixel Snapshots. The changed branding test and the new internals test measure element boxes, which the ADR allows.
- ADR 0014: Report Client Errors and Logs to Sentry. The shared TanStack Query cache handler still reports failed queries. Its proof moves from an E2E test to a unit test of `src/lib/queryClient.ts`.

Reviewed, not touched: every other accepted ADR in `docs/adr/README.md`. Superseded ADRs were read as history only.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.

## Standards and Guides

No architectural decision was taken, so no standard or guide changes.
