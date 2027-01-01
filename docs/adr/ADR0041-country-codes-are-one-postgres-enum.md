# ADR 0041: Country Codes Are One Postgres Enum

- Status: Accepted
- Created: 2027-01-01
- Updated: 2027-01-01

## Context

A **player**'s **nationality** was a `text` column with a check constraint that listed the supported countries. The generated database types showed it as any string, so only the app's own schema narrowed it. **Tournaments** have a **host country** from the same list, and more tables may follow.

A country is supported only when the app has its flag and its name in every UI language. The set is therefore small, changes rarely, and only grows together with a code change.

## Decision

The supported **country codes** are the values of one Postgres enum, `public.country_code`. Every column that holds a country uses it. The app mirrors it once, as the `countryCodes` list in shared code, and a unit test fails when the two differ.

To add a country, a migration runs `alter type public.country_code add value`, and the same change adds the code to the app's list, its flag and its six names.

## Alternatives Considered

- A `text` column with a check constraint per table. Rejected: each new country changes every table's constraint, and a forgotten one refuses valid rows.
- A `text` domain with one check constraint. Rejected: the list is in one place, but the generated types still show any string.
- A `countries` table with foreign keys. Rejected: it suits countries that people edit as data, while here a new one always needs code.

## Consequences

- Positive: a new country is one statement in the database, for every table at once.
- Positive: the generated types list the codes, so TypeScript catches a mismatch before a request is made.
- Negative: removing or renaming a code means creating a new enum and converting every column that uses it.
- Negative: a value added to the enum can't be used in the same transaction, so a migration can't add a country and insert rows with it.
- Negative: an enum sorts in the order its values were declared, so a list sorted by country needs the translated names.
