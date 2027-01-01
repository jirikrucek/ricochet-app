## Context

The [proposal](proposal.md) turns the placeholder at `/tournaments` into a second list beside the **player overview**. Today everything a list needs lives in `src/modules/players/`: the **filters panel**, the pagination, the hooks that keep the **visitor** oriented, the search param schema, the paged request and its error helpers. A **module** can't import another (ADR 0016, ADR 0024), so each part the second list uses has to move to **shared code**.

In the database, `players.nationality` is `text` with a check constraint. The `player_nationalities` view and the `player_sorted` composite type depend on the column.

## Goals / Non-Goals

**Goals:**

- Meet the [tournament overview spec](specs/tournaments/tournament-overview/spec.md) with the same building blocks as the **player overview**.
- Keep one list of supported **country codes** in the database and one in the app.
- Keep the frontend that is live today working after each migration.

**Non-Goals:**

- A generic list framework. Each overview keeps its own table, search schema, query and feature component.
- Any change to what the **player overview** does.

## Decisions

### Components

Lightweight C4 component view of the app and the database objects it reads.

```mermaid
flowchart TD
    V[Visitor] --> R1["/tournaments route"]
    V --> R2["/players route"]
    subgraph App[Ricochet app]
        R1 --> T[tournaments module]
        R2 --> P[players module]
        T --> S[Shared code: list filters, pagination, orientation hooks, country flag, country codes, paged request]
        P --> S
    end
    subgraph DB[Supabase Postgres]
        TF[tournaments_sorted] --> TT[(tournaments)]
        TV[tournament_host_countries] --> TT
        PF[players_sorted] --> PT[(players)]
        PV[player_nationalities] --> PT
        TT --> E{{country_code enum}}
        PT --> E
    end
    S -->|PostgREST| TF
    S -->|PostgREST| TV
    S -->|PostgREST| PF
    S -->|PostgREST| PV
```

- The modules never import each other. Each names its own function and view, and the shared request only pages.
- RLS on each table limits what the functions and views return, because both run as the caller.

### One Postgres enum for country codes

`public.country_code` holds the seven codes. `players.nationality` and `tournaments.host_country` both use it. The app's list, `countryCodes` in `src/shared/domain/`, mirrors it, and a unit test compares the two through the generated types. A country is supported once the app has its flag. Its own language doesn't have to be one of the app's.

Alternatives considered:

- A `text` column with a check constraint per table, as today. Rejected: each new country changes every table's constraint.
- A `text` domain with one check constraint. Rejected: the generated types would still show any string.
- A `countries` table with foreign keys. Rejected: it suits countries people edit as data, while a new one here always needs a flag in the code.

It gets no ADR: converting the columns back is one small migration, and an enum for a fixed list is what `player_sex` already does.

The migration drops `player_nationalities`, drops the check constraint, converts the column and the composite type's attribute, and recreates the view with the same options and grants. PostgREST still returns the code as a JSON string and still filters it with `.eq()`, so the live frontend sees no difference. An unknown code in a filter now raises an error instead of matching nothing. The app never sends one, because the search schema replaces it with the default.

### Sorting in the backend with two positions

`tournaments_sorted(ui_language)` follows ADR 0020: it returns every row with a unique position, and descending reverses every key. It returns two positions, because there are two sortable columns:

| Position | Keys, ascending | Default direction |
| --- | --- | --- |
| `name_position` | name A to Z, end date newest first, start date newest first, id | ascending |
| `date_position` | end date, start date, name Z to A, id | descending, so the newest comes first and equal dates run A to Z |

A position per column keeps the client's order clause to one column. Ordering by the plain columns in PostgREST was rejected, because the name needs a collation per UI language. One function per column was rejected, because both would repeat the same body.

The names use the existing `player_name_*` collations. They are the one ICU collation per UI language that ADR 0020 asks for, and only their name mentions **players**. Renaming them would change `players_sorted` for no gain in behavior.

### The table holds what the detail page needs

`tournaments` stores the name, **host country**, exact dates, and the **venue**'s name and map link. The function returns only what the overview shows. The map link must start with `https://`, so a stored value can never run script when the detail page renders it as a link.

### What moves to shared code

| From `src/modules/players/` | To `src/shared/` | Change |
| --- | --- | --- |
| `ui/list-filters/` | `ui/list-filters/` | none |
| `ui/PlayerPagination.tsx`, `ui/pageRange.ts` | `ui/ListPagination.tsx`, `ui/pageRange.ts` | strings move to `listPagination.*` |
| `NationalityFlag` in `ui/PlayerTable.tsx` | `ui/CountryFlag.tsx` | takes a **country code** |
| The sort button in `ui/PlayerTable.tsx`, the loading skeleton | `ui/SortableColumnHeader.tsx`, `ui/ListTableSkeleton.tsx` | the header can be unsorted |
| The error message with Retry in `PlayerOverview.tsx` | `ui/ListLoadError.tsx` | its button's text moves to `listLoadError.retry` |
| The nationality options in `ui/PlayerFilters.tsx` | `ui/filterOptions.tsx` | takes **country codes** |
| `useCanonicalPage`, `useFilterAnnouncement`, `usePageChangeOrientation` in `features/` | `ui/` | no route or **player** type of their own |
| `sortDirections`, `all`, `orAll`, `isSameViewIgnoringPage`, the page param in `domain/` | `domain/types/listSearch.ts`, `domain/utils/` | generic over the view |
| `nationalities` in `domain/types/player.ts` | `domain/types/countryCode.ts` | renamed `countryCodes` |
| `withStatus`, `FetchOptions`, the paging in `fetchPlayersPage` | `data-access/api/` | the paging becomes `fetchListPage` |

The E2E helpers both overviews' specs use move to `tests/e2e/listOverview.ts`.

The translation keys `nationalities.*` become `countries.*`, since a **host country** isn't a nationality. Copying the parts was rejected, because the List Filters Standard forbids it. Moving only some of them was rejected, because the modules would then drift apart.

### Search params

`sort` is `date` or `name`, `direction` is `desc` or `asc`, `country` is a **country code** or `all`, and `page` is a positive integer. The defaults are `date`, `desc`, `all` and `1`, and the route strips them from the URL. The **player overview** keeps its `sort=asc|desc`, so links to it stay valid.

### Dates

`data-access/api/` validates the dates as ISO strings. A pure function in the **module**'s `domain/` formats them with `Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).formatRange(start, end)`, which gives one month when both dates share it. Both dates are read as UTC, so a **visitor**'s time zone never shifts the month.

## Risks / Trade-offs

- [A moved file changes the **player overview**] → The moves are the first slice, verified by the existing tests with no change to what they expect. Only import paths and renamed keys change in them.
- [Converting the column locks `players` while it is rewritten] → The table has about a hundred rows, so the lock lasts milliseconds.
- [An enum value can't be removed easily] → Countries are added, not removed. Removing one means a new enum and converting both columns.
- [`formatRange` output differs between browser versions in spacing or dash] → Unit tests pin the single-month format in each language, and the E2E test checks the range in English.
- [Production shows "No tournaments yet" until the script runs] → The issue's Proposal says so, and the page shows only its heading today, so nobody loses anything. The script is ready before the merge. The Security Standard asks for two pull requests when a frontend needs new production data. The owner chose one at the review, because the page works without the data.

## Migration Plan

1. The pull request carries two migrations: the enum with the converted **nationality**, then `tournaments`. Preview gets them once the checks pass, and Production on merge.
2. A person runs the Preview script on Preview, checks the page, copies the script to the Production folder, and runs it after the merge.
3. To roll back, revert the Vercel deployment. The earlier frontend works with both migrations, so neither has to be undone.

## Open Questions

None.
