# ADR Review Manifest

- Status: completed
- Review date: 2026-12-21

## Review Summary

ADR review completed for this change. No major durable architectural decisions were introduced and no new repository-level ADR files were created. The change renames words in specs, locale keys and two components to match the glossary, and changes no behavior, boundary or contract.

## In-Force ADRs Reviewed

- ADR 0005: Adopt Frontend Localization with i18next. The renamed locale key stays in one file per language under `src/locales/`, and the locale unit test still requires it in all six.
- ADR 0006: Language Selector Uses Native-Language Labels and Country Flags. The selector and its "country flag icon" wording are not touched: a language's flag is not a **nationality**.

Reviewed, not touched: every other accepted ADR in `docs/adr/README.md`. Superseded ADRs were read as history only.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.

## Standards and Guides

No architectural decision was taken, so no standard or guide changes.
