# ADR Index

Every architectural decision record, with its current status. Only `Accepted` ADRs describe how the codebase works today. See [ADRs Guide](../guides/adrs-guide.md) for when to write an ADR and how to change one.

| ADR | Title | Status |
| --- | --- | --- |
| 0001 | [Adopt SPA Platform and Core Stack](ADR0001-adopt-spa-platform-and-core-stack.md) | Accepted |
| 0002 | [Adopt Type-Safe Frontend Architecture](ADR0002-adopt-type-safe-frontend-architecture.md) | Superseded by ADR 0030, ADR 0031, ADR 0032, ADR 0033 and ADR 0034 |
| 0003 | [Establish Domain Boundaries and Repository Seams](ADR0003-establish-domain-boundaries-and-repository-seams.md) | Superseded by ADR 0012 |
| 0004 | [Adopt Monorepo Layout for App and Shared Contracts](ADR0004-adopt-monorepo-layout-for-app-and-shared-contracts.md) | Superseded by ADR 0007 |
| 0005 | [Adopt Frontend Localization with i18next](ADR0005-adopt-frontend-localization-with-i18next.md) | Accepted |
| 0006 | [Language Selector Uses Native-Language Labels and Country Flags](ADR0006-language-selector-uses-native-labels-and-flags.md) | Accepted |
| 0007 | [Adopt Single-Package Layout](ADR0007-adopt-single-package-layout.md) | Superseded by ADR 0023, ADR 0024 and ADR 0025 |
| 0008 | [Vendored Brand Artwork Keeps Its Own Colours](ADR0008-vendored-brand-artwork-keeps-its-own-colours.md) | Accepted |
| 0009 | [E2E Tests Do Not Use Pixel Snapshots](ADR0009-e2e-tests-do-not-use-pixel-snapshots.md) | Accepted |
| 0010 | [Render Tables Without a Table Library](ADR0010-render-tables-without-a-table-library.md) | Superseded by ADR 0019 and ADR 0020 |
| 0011 | [Tests Reach Only a Local Supabase with Seed Data](ADR0011-tests-reach-only-a-local-supabase-with-seed-data.md) | Accepted |
| 0012 | [Repositories Map Supabase Rows to Domain Types](ADR0012-repositories-map-supabase-rows-to-domain-types.md) | Superseded by ADR 0016, ADR 0017 and ADR 0018 |
| 0013 | [Preview and Production Use Separate Supabase Projects](ADR0013-preview-and-production-use-separate-supabase-projects.md) | Accepted |
| 0014 | [Report Client Errors and Logs to Sentry](ADR0014-report-client-errors-and-logs-to-sentry.md) | Accepted |
| 0015 | [Shadcn Components Use Base UI Primitives](ADR0015-shadcn-components-use-base-ui-primitives.md) | Accepted |
| 0016 | [Modules Own Their Code by Default](ADR0016-modules-own-their-code-by-default.md) | Accepted |
| 0017 | [Data Access Maps Backend Rows to Domain Types](ADR0017-data-access-maps-backend-rows-to-domain-types.md) | Accepted |
| 0018 | [Trusted Business Rules Live in the Backend](ADR0018-trusted-business-rules-live-in-the-backend.md) | Accepted |
| 0019 | [Render Tables Without a Table Library](ADR0019-render-tables-without-a-table-library.md) | Accepted |
| 0020 | [Lists Are Filtered, Sorted and Paged in the Backend](ADR0020-lists-are-filtered-sorted-and-paged-in-the-backend.md) | Accepted |
| 0021 | [Lists Show Filters in a Collapsible Panel Applied with One Button](ADR0021-lists-show-filters-in-a-collapsible-panel-applied-with-one-button.md) | Accepted |
| 0022 | [List Filters Use Native Semantics First](ADR0022-list-filters-use-native-semantics-first.md) | Accepted |
| 0023 | [Adopt Single-Package Layout](ADR0023-adopt-single-package-layout.md) | Superseded by ADR 0035 |
| 0024 | [Folder Boundaries Are Enforced by ESLint](ADR0024-folder-boundaries-are-enforced-by-eslint.md) | Accepted |
| 0025 | [Type-Check App and Node Code with Separate Configs](ADR0025-type-check-app-and-node-code-with-separate-configs.md) | Accepted |
| 0026 | [Ready-for-Agent Issues Are Implemented in Claude Code Cloud Sessions](ADR0026-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions.md) | Superseded by ADR 0027 |
| 0027 | [Ready-for-Agent Issues Are Implemented in Claude Code Cloud Sessions Gated by Issue Author](ADR0027-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-gated-by-issue-author.md) | Superseded by ADR 0028 |
| 0028 | [Ready-for-Agent Issues Are Implemented in Claude Code Cloud Sessions That Read the Live Issue](ADR0028-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-that-read-the-live-issue.md) | Superseded by ADR 0029 |
| 0029 | [Ready-for-Agent Issues Are Implemented in Claude Code Cloud Sessions Started by the Label Alone](ADR0029-ready-for-agent-issues-are-implemented-in-claude-code-cloud-sessions-started-by-the-label-alone.md) | Accepted |
| 0030 | [Route with TanStack Router File-Based Routes](ADR0030-route-with-tanstack-router-file-based-routes.md) | Accepted |
| 0031 | [Server State Lives in TanStack Query](ADR0031-server-state-lives-in-tanstack-query.md) | Accepted |
| 0032 | [Shareable View State Lives in Route Search Params](ADR0032-shareable-view-state-lives-in-route-search-params.md) | Accepted |
| 0033 | [Forms Use React Hook Form with Zod Validation](ADR0033-forms-use-react-hook-form-with-zod-validation.md) | Accepted |
| 0034 | [Build the UI with Shadcn, Tailwind CSS and CSS Design Tokens](ADR0034-build-the-ui-with-shadcn-tailwind-css-and-css-design-tokens.md) | Accepted |
| 0035 | [Keep One App Package and Isolate CI Tools](ADR0035-keep-one-app-package-and-isolate-ci-tools.md) | Accepted |
