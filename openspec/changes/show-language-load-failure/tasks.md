## 1. Tell the visitor in the nav bar and the menu

- [ ] 1.1 Write the failing E2E tests "Chosen language can't be loaded", "Message follows the current UI language", "Chosen language can't be loaded from the phone menu" and "Reloading the page from the message" under "A language that can't load is explained" in `tests/e2e/app/language-selection.spec.ts`
- [ ] 1.2 Write failing unit tests: an older pick that fails after a newer one shows no message, and both mounted selectors share the message
- [ ] 1.3 Share the failed pick from `useLanguageSelection`, show `LanguageLoadError` under the selector with the reload button, and add its text to all six files in `src/locales/`
- [ ] 1.4 Name the message among the elevated surfaces in `DESIGN.md`
- [ ] 1.5 Look at the message at 1280px, 744px and 375px in the running app
- [ ] 1.6 Run /assess-code-health on this slice alone, with `HEAD` as the fixed point before committing it, and fix its critical findings

## 2. Let the message go away

- [ ] 2.1 Write the failing E2E tests "Choosing the language again after a dropped connection" and "Closing the message" under "The language message stays until the visitor acts"
- [ ] 2.2 Clear the message on the next pick, and add the close button, which moves focus to the selector
- [ ] 2.3 Run /assess-code-health on this slice alone, with `HEAD` as the fixed point before committing it, and fix its critical findings

## 3. Make the cookie policy match

- [ ] 3.1 Write the internals test that a language that fails to load causes no reload and leaves no reload marker, in `tests/e2e/internals/cookie-consent.spec.ts`
- [ ] 3.2 Say in the cookie policy, in all six languages, that a page that fails to load is reloaded once
- [ ] 3.3 Run `openspec validate show-language-load-failure --type change --strict` and `npm run spec:coverage`
- [ ] 3.4 Run /assess-code-health on this slice alone, with `HEAD` as the fixed point before committing it, and fix its critical findings
