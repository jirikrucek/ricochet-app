# ADR Review Manifest

- Status: completed
- Review date: 2026-12-01

## Review Summary

ADR review completed for this change. No major durable architectural decisions were introduced and no new repository-level ADR files were created. Writing the document language from an i18next event is a tactical detail of `src/lib/i18n.ts`, easy to reverse and not binding on future changes.

## In-Force ADRs Reviewed

- ADR 0005: Adopt Frontend Localization with i18next. The change stays inside the files it names, `src/lib/i18n.ts` and `src/locales/languages.ts`.
- ADR 0009: E2E Tests Do Not Use Pixel Snapshots. The new E2E tests assert the `lang` attribute.

Reviewed, not touched: every other accepted ADR in `docs/adr/README.md`. Superseded ADRs were read as history only.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.

## Standards and Guides

No architectural decision was taken, so no standard or guide changes.
