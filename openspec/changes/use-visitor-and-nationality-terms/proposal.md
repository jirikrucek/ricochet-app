## Why

[#571](https://github.com/jirikrucek/ricochet-app/issues/571) found two **glossary** terms used against the glossary. Specs say "user" for a **visitor**, which the glossary lists as a word to avoid. The player overview spec, the locale keys and two components say "country" for a **nationality**. The glossary is the one language specs, tests and code share, so each place that departs from it makes the next reader ask whether two words mean two things.

## What Changes

- **Visitor**: "user" becomes "visitor" in the specs `app/language-selection`, `app/navigation` and `app/branding`, in their purpose lines and in the scenario steps and requirement name that say it. The requirement "Logo takes the user to the home page" becomes "Logo takes the visitor to the home page", and its E2E `test.describe` is renamed with it.
- **Nationality**: the player overview spec says the **nationality**'s localized name where it said "country name": in the requirement "Nationality is shown as a flag with a localized country name" (removed and added again as "...localized nationality name", with its scenario "Tooltip shows the country name" renamed to "Tooltip shows the nationality name"), in the **nationality** filter, in the **applied filter** chip and in the translation requirement. The matching E2E titles are renamed.
- **Locale keys and names**: the `countries.*` locale keys become `nationalities.*` in all six locale files, and the `countries` and `countryName` names in `PlayerFilters.tsx` and `PlayerTable.tsx` become nationality names.
- **Glossary**: the **nationality** entry allows "country" for flag artwork, as well as when quoting the source ranking list. A flag stays a country's flag: `Flag.tsx`, `flags.ts`, the `countryCode` props and the `data-country` attribute, and the language selector's "country flag icon" wording ([ADR 0006](../../../docs/adr/ADR0006-language-selector-uses-native-labels-and-flags.md)) do not change.
- **Comments**: the three code comments that say "country" for a **nationality** now say nationality or flag: `FilterField.tsx:13`, `player.ts:4` and `flags.ts:9`.

No app behavior changes: a **visitor** sees and hears the same names, flags and tooltips.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app/branding`: the requirement "Logo takes the user to the home page" is renamed "Logo takes the visitor to the home page".
- `app/language-selection`: the scenario steps of "Language options display native names" and "Language options display a country flag icon" name the **visitor**, not the user.
- `app/navigation`: the scenario "Keyboard focus stays in the open menu" of "Menu button is accessible and localized" names a keyboard **visitor**, not a keyboard user.
- `players/player-overview`: three requirements say the **nationality**'s localized name, not the country name, and one requirement is removed and added again under a name and a scenario name that say nationality, since a modified requirement cannot rename a scenario.

## Below the Spec

- **Purpose lines say "visitor"** (fails test 3: a product owner would not keep a purpose line as a scenario): the purpose lines of `app/branding` and `app/language-selection` are not requirements, so the deltas cannot carry them; they are edited in `openspec/specs/`, and `grep -rnw user openspec/specs` proves it.
- **The locale keys and code names say nationality** (fails test 2: a visitor does not perceive a key or a variable name): proven by the locale unit test `src/locales/resources.unit.test.ts`, which fails when a renamed key is missing from one of the six locale files, and by the E2E tests "Flag named in the current UI language" and "Tooltip shows the nationality name", which fail when a lookup still reads the old key.
- **The glossary's nationality entry allows "country" for flag artwork** (fails test 1: a visitor never meets a glossary): proven by reading the entry; no test covers it.
- **Code comments say nationality or flag** (fails test 1: a visitor never reads a code comment): proven by `grep -rn -i country src`, which finds only identifiers that name flag artwork (`countryCode`, `flagsByCountryCode`, `data-country`); no test covers it.

## Impact

- **Specs:** `openspec/specs/app/branding/spec.md`, `openspec/specs/app/language-selection/spec.md`, `openspec/specs/app/navigation/spec.md` and `openspec/specs/players/player-overview/spec.md`, through the deltas in this change, and the purpose lines of the first two directly.
- **Tests:** `tests/e2e/app/branding.spec.ts` and `tests/e2e/players/nationality-flags.spec.ts` (renamed `test.describe` and test titles).
- **App code:** `src/locales/{en,cs,de,pl,nl,hu}.ts`, `src/modules/players/ui/PlayerFilters.tsx`, `src/modules/players/ui/PlayerTable.tsx`, and the comments in `src/modules/players/ui/list-filters/FilterField.tsx`, `src/modules/players/domain/types/player.ts` and `src/shared/ui/flags.ts`.
- **Glossary:** `glossary/business.md`.
- **Dependencies:** none.

## Out of Scope

- Other wording changes in the specs.
- The flag artwork's names (`Flag.tsx`, `flags.ts`, `countryCode`, `data-country`): a flag is a country's flag.
- The language selector's "country flag icon" wording and [ADR 0006](../../../docs/adr/ADR0006-language-selector-uses-native-labels-and-flags.md): a language's flag is not a **nationality**.
- Adding a term for "country" to the glossary.

## Traceability

- Issue: [#571, Use the glossary terms Visitor and Nationality in the specs and code](https://github.com/jirikrucek/ricochet-app/issues/571)
- Decision: [open question 1, answered "a"](https://github.com/jirikrucek/ricochet-app/issues/571#issuecomment-7907228288)
- Source: the `/audit-codebase` run at `21a4598`.
