# Rejected Findings

`/audit-codebase` remembers across runs what it vetted and rejected. Each run reads this file before it audits and leaves out every finding listed here. This file changes only through a merged pull request, so a reviewer has approved every entry. A run proposes its changes in its own PR, whose body carries the run's record. To reconsider a finding, for example a `not now` one whose priority has grown, delete its row in a PR: the next run reports it again.

## Entries

One row per rejected finding:

- **Finding**: the problem, in one line.
- **Evidence**: the `file:line` locations it cites. Name a secret by its location and credential type, never its value.
- **Kind**: `by design` when the code is meant to work this way, or `not now` when the finding holds but isn't worth doing yet. A `by design` entry is a candidate for an ADR or a standard. Once an accepted ADR or a standard records the decision, the entry is removed.
- **Reason**: why it was rejected, in one line.
- **Judged at**: the short commit the finding was vetted at. When the cited code changes after that commit, the next run vets the finding again.

| Finding | Evidence | Kind | Reason | Judged at |
| --- | --- | --- | --- | --- |
| `players_sorted` ranks the whole players table before the filters apply | `supabase/migrations/20261103120000_list_players_on_the_server.sql`, `src/modules/players/data-access/api/fetchPlayersPage.ts:30-46` | not now | The seed has 100 rows and nothing is measured; revisit with EXPLAIN when the player count grows | `21a4598` |
| The player table waits for the nationalities request, and either failure shows one error | `src/modules/players/features/player-overview/PlayerOverview.tsx:85-89` | by design | Both requests run in parallel, and the shared error state is deliberate and unit-tested | `21a4598` |
| Sentry samples 100% of traces in every environment | `src/lib/sentry.ts:23` | not now | At current traffic, full sampling is what feeds the P95 LCP and INP alerts | `21a4598` |
| All six locales ship in the first-load bundle | `src/locales/resources.ts:1-14` | not now | A few KB gzipped, well within the bundle budget | `21a4598` |
| Hook and tool entry scripts have no unit tests | `.agents/hooks/askBeforeTestEdit.ts`, `.agents/hooks/runFastChecks.ts`, `tools/github/tickChecklist.ts`, `tools/github/readPrChecks.ts` | by design | They are thin I/O entry files; their logic lives in sibling modules that have unit tests | `21a4598` |
| Player helpers have no unit tests of their own | `src/modules/players/ui/list-filters/appliedFilters.ts`, `src/modules/players/features/player-overview/useCanonicalPage.ts`, `src/modules/players/data-access/api/withStatus.ts` | by design | `PlayerOverview`, `ListFilters` and `fetchPlayersPage` unit tests cover them through behaviour | `21a4598` |
| No test covers a page beyond the last against the real backend | `src/modules/players/data-access/api/fetchPlayersPage.ts:49-55` | by design | `fetchPlayersPage.integration.test.ts:72` already covers it | `21a4598` |
| A failed query hides the filters, so the view can't be changed from the error state | `src/modules/players/features/player-overview/PlayerOverview.tsx:89-105` | not now | The spec asks only for an error with Retry, and the nav still leads away | `21a4598` |
| Invalid search params stay in the URL while the view shows defaults | `src/modules/players/features/player-overview/useCanonicalPage.ts`, `src/routes/players/index.tsx:12` | by design | TanStack Router's `Transitioner` rewrites the URL to the validated search on first load | `21a4598` |
| An out-of-range page is fetched and cached under two query keys | `src/modules/players/data-access/usePlayersPage.ts:17`, `src/modules/players/data-access/api/fetchPlayersPage.ts:49-55` | not now | Happens only on stale links, and the result is correct | `21a4598` |
| Agent hooks can be bypassed by shell edits and wrappers | `.claude/settings.json:30`, `.agents/hooks/mergeAndDiscard.ts` | by design | `docs/guides/hooks-guide.md` documents the gap | `21a4598` |
| The Stop hook's check has no timeout | `.agents/hooks/runFastChecks.ts:28` | not now | The harness's own hook timeout bounds a hung check | `21a4598` |
| Hosted Supabase Auth settings aren't recorded, and `authenticated` has the same grants as `anon` | `supabase/config.toml`, `supabase/migrations/20261019120000_create_players.sql` | not now | The app has no sign-in, and no policy grants `authenticated` more than `anon` | `21a4598` |
| The CSP allows `wss://*.supabase.co` although the app uses no Realtime | `vercel.json:19` | not now | Realtime is part of the adopted stack (ADR 0001) | `21a4598` |
