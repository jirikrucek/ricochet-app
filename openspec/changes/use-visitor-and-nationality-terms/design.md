## Context

The proposal renames words, not behavior. What each word looks like today:

- **"user" in specs**: `openspec/specs/app/branding/spec.md` (purpose line, requirement name "Logo takes the user to the home page"), `app/language-selection/spec.md` (purpose line, two scenario steps) and `app/navigation/spec.md` (two steps of "Keyboard focus stays in the open menu"). The requirement name is copied verbatim into the E2E `test.describe` in `tests/e2e/app/branding.spec.ts`, as the [Testing Standard's Spec scenarios](../../../docs/standards/testing-standard.md#spec-scenarios) requires.
- **"country" for a nationality**: the six locale files hold the names of the six **nationalities** under `countries.<CODE>`; `PlayerFilters.tsx` builds its options from `t('countries.<CODE>')` into a `countries` list, and `PlayerTable.tsx` reads a `countryName` the same way. `tests/e2e/players/nationality-flags.spec.ts` copies the requirement name and the scenario name "Tooltip shows the country name".
- **"country" for a flag**: `Flag.tsx` takes a `countryCode` and writes `data-country`; `flags.ts` maps ISO codes to artwork; `languages.ts` gives each UI language a `countryCode`. These name a country's flag, and the language selector's flags are not **nationalities**.

The in-force ADRs that touch this change:

- **ADR 0005**: localization uses i18next with one locale file per language in `src/locales/`, and the locale unit test `src/locales/resources.unit.test.ts` requires every default-language key in every locale. The key rename must keep that parity.
- **ADR 0006**: the language selector shows a native name and a country flag. It stays as it is.

No ADR in force needs revisiting.

## Goals / Non-Goals

**Goals:**

- The specs call a person using the app a **visitor**, and the player overview spec, the locale keys and the two components call a player's country the **nationality**, comments included.
- Each renamed requirement and scenario keeps an E2E test titled with its new name, verbatim.
- The glossary says where "country" is still the right word: flag artwork.
- No comment in `src` says "country" for a **nationality**.

**Non-Goals:**

- Changing what a **visitor** sees or hears.
- Renaming the flag artwork's code (`Flag.tsx`, `flags.ts`, `countryCode`, `data-country`) or the selector's "country flag icon".
- Other wording changes in the specs.

## Decisions

- **The renamed requirement is removed and added again, not renamed.** The delta format has a `RENAMED` operation for a requirement's name, but a `MODIFIED` requirement cannot rename its scenario, and the scenario "Tooltip shows the country name" must say nationality too. So "Nationality is shown as a flag with a localized country name" is `REMOVED` and "Nationality is shown as a flag with a localized nationality name" is `ADDED`, with the same behavior. Alternative: keep the scenario's old name and only rename the requirement. Rejected: it leaves "country" in a spec the issue asks to clean. "Logo takes the user to the home page" has no scenario to rename, so it uses `RENAMED` and a `MODIFIED` under the new name.
- **The purpose lines are edited in `openspec/specs/` directly.** A delta carries requirements only, and a purpose line is no requirement, so no delta can change it.
- **The locale key is `nationalities.<CODE>`.** It names what the key translates, the **nationality**'s name, in the plural the old key used. Alternative: `nationality.<CODE>`, which would sit beside the existing `players.columns.nationality` string key. Rejected: one key would then be both a string and an object path in a different place, and the plural matches `nationalities` in `src/modules/players/domain/types/player.ts`.
- **The component names are `nationalityOptions` and `nationalityName`.** `countries` in `PlayerFilters.tsx` holds the filter's options, not nationalities alone, so `nationalityOptions` says what the list is; `countryName` becomes `nationalityName`.
- **The glossary entry keeps the "except when quoting the source ranking list" clause and adds "and for flag artwork".** The entry's definition, "The country a player represents", keeps "country" as the English word for what a nationality refers to: a definition may use it, and the avoid column is for the words a reader should not choose instead of the term.
- **Three comments are reworded.** `FilterField.tsx:13` says "a flag with a nationality name". `player.ts:4` says "Adding a nationality is deliberate: a migration, a flag asset, and six translations." `flags.ts:9` says "anything else that shows a flag, such as a player's nationality", because the map holds flag artwork. The identifiers `flagsByCountryCode`, `countryCode` and `data-country` stay: they name a flag's country.

## Risks / Trade-offs

- [A renamed key is missed in one locale file, so a tooltip shows its key] -> the locale unit test fails on a missing key, and the E2E tests "Flag named in the current UI language" and "Tooltip shows the nationality name" fail on a lookup of a key that no longer exists. Type-checking does not catch it, because `t` takes a template-string key.
- [The change's `REMOVED` and `ADDED` pair hides that the behavior is the same] -> the `REMOVED` requirement's **Reason** says so, and the proposal says no app behavior changes.
- [A copy of the old requirement name survives in a test title] -> `npm run spec:validate` fails on a scenario without a verbatim test and on a test that covers no scenario.

## Migration Plan

None: no data, API or URL changes. Rolling back is reverting the commits.

## Open Questions

None.
