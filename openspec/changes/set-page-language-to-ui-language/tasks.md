## 1. Slice: the page language follows the UI language

- [ ] 1.1 Write failing unit tests in `src/lib/i18n.unit.test.ts` (jsdom environment) for `src/lib/i18n.ts`: with the detected browser language `cs-CZ`, `document.documentElement.lang` is `cs` once the module is loaded; with `fr-FR` it is `en`; after `i18n.changeLanguage('de')` it is `de`. Each test loads a fresh module (`vi.resetModules`) with `localStorage` cleared and `navigator.language` stubbed. Confirm they fail on today's code.
- [ ] 1.2 In `src/lib/i18n.ts`, register a `languageChanged` handler before `init()` that sets `document.documentElement.lang` to `resolveSupportedLanguage(i18n.resolvedLanguage ?? i18n.language)`. Make 1.1 pass.
- [ ] 1.3 Add the E2E tests to `tests/e2e/app/language-selection.spec.ts`, inside the describe "Page language follows the UI language": one test per Examples row of "Choosing a language sets the page language", titled `Choosing a language sets the page language: <language>`, each choosing the language in the nav bar's selector; "A detected language sets the page language" and "An unsupported browser language sets the page language to English", each with `test.use({ locale })` (`cs-CZ`, `fr-FR`) and opening `/players`.
- [ ] 1.4 Run the E2E tests of `language-selection.spec.ts` and confirm they pass. Revert 1.2 temporarily and confirm they fail, then restore it.
- [ ] 1.5 Run `npm run spec:coverage` and confirm it passes in both directions.
- [ ] 1.6 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 2. Wrap-up

- [ ] 2.1 Run `openspec validate set-page-language-to-ui-language --type change --strict`.
- [ ] 2.2 Run the branch check from `AGENTS.md`.
