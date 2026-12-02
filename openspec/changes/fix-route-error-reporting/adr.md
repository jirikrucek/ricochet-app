# ADR Review Manifest

- Status: completed
- Review date: 2026-12-02

## Review Summary

ADR review completed for this change. No durable architectural decision was introduced and no new repository-level ADR file was created. Setting one router option so route render errors reach the boundary ADR 0014 already names is a tactical detail, easy to reverse.

## In-Force ADRs Reviewed

- ADR 0014: Report Client Errors and Logs to Sentry. The change makes route render errors follow it.
- ADR 0005: Adopt Frontend Localization with i18next. The fallback keeps its `errors` translations.
- ADR 0009: E2E Tests Do Not Use Pixel Snapshots. The new E2E test asserts roles and text.

Reviewed, not touched: every other accepted ADR in `docs/adr/README.md`. Superseded ADRs were read as history only.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.

## Standards and Guides

No architectural decision was taken, so no standard or guide changes.
