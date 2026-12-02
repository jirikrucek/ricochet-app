# ADR Review Manifest

- Status: completed
- Review date: 2026-12-02

## Review Summary

ADR review completed for this change. No major durable architectural decisions were introduced and no new repository-level ADR files were created. The change configures the existing `cn` class merger with the design system's theme names, adds a unit test guard and a one-line rule to the design system standard; it does not depart from an accepted ADR.

## In-Force ADRs Reviewed

- ADR 0001: Adopt SPA Platform and Core Stack. Not affected.
- ADR 0002: Adopt Type-Safe Frontend Architecture. Not affected.
- ADR 0005: Adopt Frontend Localization with i18next. Not affected, because no string changes.
- ADR 0006: Language Selector Uses Native-Language Labels and Country Flags. Not affected.
- ADR 0008: Vendored Brand Artwork Keeps Its Own Colours. Not affected.
- ADR 0009: E2E Tests Do Not Use Pixel Snapshots. The new scenario asserts a computed font size, not pixels.
- ADR 0011: Tests Reach Only a Local Supabase with Seed Data. Not affected; the unit tests use no database.
- ADR 0013: Preview and Production Use Separate Supabase Projects. Not affected.
- ADR 0014: Report Client Errors and Logs to Sentry. Not affected, because no Supabase call is added.
- ADR 0015: Shadcn Components Use Base UI Primitives. The Base UI components stay; only the merger they call is configured.
- ADR 0016: Modules Own Their Code by Default. `src/ui/` stays shared code.
- ADR 0017: Data Access Maps Backend Rows to Domain Types. Not affected.
- ADR 0018: Trusted Business Rules Live in the Backend. Not affected.
- ADR 0019: Render Tables Without a Table Library. Not affected.
- ADR 0020: Lists Are Filtered, Sorted and Paged in the Backend. Not affected.
- ADR 0021: Lists Show Filters in a Collapsible Panel Applied with One Button. The Apply button keeps its place; only its font size is restored.
- ADR 0022: List Filters Use Native Semantics First. Not affected.
- ADR 0023: Adopt Single-Package Layout. Not affected.
- ADR 0024: Folder Boundaries Are Enforced by ESLint. Not affected; the change stays inside `src/ui/`.
- ADR 0025: Type-Check App and Node Code with Separate Configs. Not affected.
- ADR 0028: Ready-for-Agent Issues Are Implemented in Claude Code Cloud Sessions That Read the Live Issue. Describes how this change is implemented; not affected.

ADRs 0003, 0004, 0007, 0010, 0012, 0026 and 0027 are superseded and were read only as history.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.

## Standards and Guides

- Updated `docs/standards/design-system-standard.md` with the rule that a new `--text-*`, `--spacing-*` or `--container-*` token is also registered in `src/ui/cn.ts`.
- No guide needed a change.
