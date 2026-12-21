## 1. Slice: the logo requirement says visitor

- [x] 1.1 Run `npm run spec:coverage` and confirm it fails: the delta's requirement "Logo takes the visitor to the home page" has no E2E test titled with it.
- [x] 1.2 In `tests/e2e/app/branding.spec.ts`, rename the `test.describe` "Logo takes the user to the home page" to "Logo takes the visitor to the home page".
- [x] 1.3 Run `npm run spec:coverage` and the E2E tests of `tests/e2e/app/branding.spec.ts`, and confirm they pass.
- [x] 1.4 Run `/assess-code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 2. Slice: the purpose lines say visitor

- [x] 2.1 In `openspec/specs/app/branding/spec.md` and `openspec/specs/app/language-selection/spec.md`, change "users" to "visitors" in the purpose line of each.
- [x] 2.2 Run `grep -rnw "user\|users" openspec/specs` and confirm that no hit is a purpose line, and run `grep -n visitors openspec/specs/app/branding/spec.md openspec/specs/app/language-selection/spec.md` and confirm that line 5 of both files is a hit. The word "user" left in a requirement or scenario of `openspec/specs/` is the one the deltas of this change replace at archive.
- [x] 2.3 Run `/assess-code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 3. Slice: the nationality's name is shown under a requirement that says nationality

- [x] 3.1 Run `npm run spec:coverage` and confirm it fails: the delta's requirement "Nationality is shown as a flag with a localized nationality name" and its scenario "Tooltip shows the nationality name" have no E2E test titled with them.
- [x] 3.2 In `tests/e2e/players/nationality-flags.spec.ts`, rename the `test.describe` to "Nationality is shown as a flag with a localized nationality name" and the test "Tooltip shows the country name" to "Tooltip shows the nationality name".
- [x] 3.3 Run `npm run spec:coverage` and the E2E tests of `tests/e2e/players/nationality-flags.spec.ts`, and confirm they pass.
- [x] 3.4 Run `/assess-code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 4. Slice: the locale keys and component names say nationality

- [x] 4.1 In `src/locales/en.ts` only, rename `countries` to `nationalities`. Run `npx vitest run --project unit src/locales/resources.unit.test.ts` and confirm it fails on the five locale files that still hold `countries`. Run the E2E tests of `tests/e2e/players/nationality-flags.spec.ts` and confirm "Tooltip shows the nationality name" fails, since the English lookup reads the old key. "Flag named in the current UI language" still passes, because it reads the Czech file.
- [x] 4.2 Rename `countries` to `nationalities` in `src/locales/{cs,de,hu,nl,pl}.ts`.
- [x] 4.3 In `src/modules/players/ui/PlayerFilters.tsx`, read `nationalities.${nationality}` and rename the `countries` list to `nationalityOptions`. In `src/modules/players/ui/PlayerTable.tsx`, read `nationalities.${nationality}`, rename `countryName` to `nationalityName` and change the comment "localized country name" to "localized nationality name". Change the comment "such as a flag with a country name" in `src/modules/players/ui/list-filters/FilterField.tsx` to "such as a flag with a nationality name". Leave `countryCode`, `data-country` and the flag modules as they are.
- [x] 4.4 Run the locale unit test and the E2E tests under `tests/e2e/players/`, and confirm they pass. Run `grep -rn "countries\|countryName" src tests` and confirm it finds nothing.
- [x] 4.5 Run `/assess-code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 5. Slice: the glossary says where country is still right

- [x] 5.1 In `glossary/business.md`, change the Nationality entry's avoid column to "country (except for flag artwork, and when quoting the source ranking list)". Leave its definition as it is.
- [x] 5.2 Run `npm run docs:check` and confirm it passes, and run `grep -c "except for flag artwork, and when quoting the source ranking list" glossary/business.md` and confirm it prints 1.
- [x] 5.3 Run `/assess-code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 6. Slice: the code comments say nationality or flag

- [x] 6.1 In `src/modules/players/domain/types/player.ts`, change the comment "Adding a country is deliberate" to "Adding a nationality is deliberate". In `src/shared/ui/flags.ts`, change the comment "anything else that shows a country, such as a player's nationality" to "anything else that shows a flag, such as a player's nationality". Leave `flagsByCountryCode`, `countryCode` and `data-country` as they are.
- [x] 6.2 Run `grep -rn -i country src` and confirm it finds only `countryCode`, `flagsByCountryCode` and `data-country`. Run `npx prettier --check src`, `npm run lint` and `npm run typecheck`, and confirm they pass.
- [x] 6.3 Run `/assess-code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 7. Wrap-up

- [x] 7.1 Run `openspec validate use-visitor-and-nationality-terms --type change --strict` and `npm run spec:validate`, and confirm both pass.
- [x] 7.2 Confirm no requirement or scenario in the change's deltas says "user" for a person using the app, or "country" for a nationality: `grep -rniw "user\|country" openspec/changes/use-visitor-and-nationality-terms/specs` finds only the glossary reference files, the `RENAMED` FROM line of "Logo takes the user to the home page", "a country flag icon" in the `language-selection` delta, and the `REMOVED` requirement's name and reason in the `player-overview` delta.
- [x] 7.3 Run the branch check from `AGENTS.md`.
