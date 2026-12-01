## Why

`index.html` hard-codes `<html lang="en">` and nothing changes it, so when the interface is in Czech, German, Hungarian, Dutch or Polish the page still says it is English. Screen readers then pronounce the text with English rules, browsers offer to translate an "English" page, and `:lang()` rules and hyphenation are wrong. The language selector changes only the strings.

## What Changes

- The page language (`document.documentElement.lang`) always equals the UI language, as a supported language code: once the language has been detected on load, and again on every language change.
- A detected language that is not supported, such as `fr`, is shown as `en`, the language the **visitor** actually sees, so the page language never names a language the interface doesn't use.
- No change to the selector, the translations, or `index.html`'s static `lang="en"`, which stays as the value before the script runs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app/language-selection`: a new requirement that the page language follows the UI language, for a language the **visitor** chooses and for one detected from the browser.

## Impact

- **App code:** `src/lib/i18n.ts`.
- **Tests:** a unit test for `src/lib/i18n.ts` (`src/lib/i18n.unit.test.ts`) and E2E tests in `tests/e2e/app/language-selection.spec.ts`.
- **Specs:** `openspec/specs/app/language-selection/spec.md`, through the delta in this change.
- **Dependencies:** none.

## Out of Scope

- Setting `dir`. All six languages are left-to-right.
- Setting the language on elements other than the root, such as a translated phrase inside a page in another language.
- Changing `index.html`'s `lang="en"`.

## Traceability

- Issue: [#213, Set the page language to the UI language](https://github.com/jirikrucek/ricochet-app/issues/213)
- Related: [ADR 0005](../../../docs/adr/ADR0005-adopt-frontend-localization-with-i18next.md), which places the i18next setup in `src/lib/i18n.ts`.
