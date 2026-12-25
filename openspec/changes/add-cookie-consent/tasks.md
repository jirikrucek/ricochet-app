## 1. Read the policy and decide on first visit

- [x] 1.1 Write the failing Playwright scenario “Reading the policy before deciding” under “Informed choice on first visit”. Check Czech copy, keyboard access, focus return and both actions. Add a failing unit test for malformed decisions and storage without an expiry.
- [x] 1.2 Write a Playwright internals test using the local Sentry fixture. Observe cookies, local and session storage and intercepted reporting before choosing and after each choice in fresh contexts. Record the observed names, purposes and durations for policy copy.
- [x] 1.3 Connect decision storage to an in-flow prompt in the shared layout and a policy sheet reachable from both the prompt and footer. Translate all copy for every supported language. Keep Sentry initialization independent of the prompt.
- [x] 1.4 Verify that a **visitor** can read the policy on narrow and wide layouts, dismiss it without deciding and choose either action. Run the new tests and check the accessibility results.
- [x] 1.5 Run /assess-code-health on this slice alone against HEAD before committing and fix critical findings.

## 2. Switch language before choosing

- [x] 2.1 Write “Switching language before a decision” under “Remember and revise the decision”. Add failing language detection unit tests for legacy preferences, malformed choices, first-load reads and writes, unavailable storage and page-only decisions.
- [x] 2.2 Gate i18next detection and caching at each storage access. Ignore unapproved legacy values, preserve immediate changes and fall back to browser detection on reload. Keep a choice in memory if persistence fails.
- [x] 2.3 Update the existing language fixture in `tests/e2e/players/overview.ts` to seed acceptance when it seeds a saved language. Keep undecided contexts clean. Run the new tests and the affected language and player scenarios.
- [x] 2.4 Run /assess-code-health on this slice alone against HEAD before committing and fix critical findings.

## 3. Decline and return

- [x] 3.1 Write “Declining and returning” under “Remember and revise the decision”. Add unit assertions that switching language after refusal never reads or saves a language preference.
- [x] 3.2 Remember refusal, close the prompt and show the current decision and the option to accept from the footer policy on every page. Verify refusal survives reopening the app and that the browser language wins.
- [x] 3.3 Run /assess-code-health on this slice alone against HEAD before committing and fix critical findings.

## 4. Accept after a refusal

- [x] 4.1 Write “Accepting after a refusal” under “Remember and revise the decision”. Add unit coverage for saving the language selected before acceptance and for subsequent switches.
- [x] 4.2 Save the current resolved language on acceptance from either entry point. Verify reload restores that language without prompting again and that configured reporting still runs.
- [x] 4.3 Run /assess-code-health on this slice alone against HEAD before committing and fix critical findings.

## 5. Withdraw approval

- [x] 5.1 Write “Withdrawing approval” under “Remember and revise the decision”. Check the displayed language before and after reload. Add unit coverage for key removal and a Playwright internals test that changes language in a second tab after withdrawal.
- [x] 5.2 Remove the saved language, retain the refusal and the current on-screen language, and update other open tabs on storage changes. Verify later changes cannot restore the preference without renewed acceptance.
- [x] 5.3 Run the consent scenarios, internals checks and spec coverage. Compare the localized policy with the observed browser state and configured Sentry traffic across both decisions.
- [x] 5.4 Run /assess-code-health on this slice alone against HEAD before committing and fix critical findings.

## 6. Disclose what Sentry receives and keep focus after a choice

- [x] 6.1 Extend “Reading the policy before deciding” to check that the policy names the visit record and IP address. Check in the internals test that the first envelope of a build with a release holds both.
- [x] 6.2 Name what Sentry receives, why and for how long in the policy in every supported language.
- [x] 6.3 Write “Deciding with the keyboard” under “Keyboard focus after a choice”, covering the prompt and the policy it opened. Move focus to the page content.
- [x] 6.4 Split `CookiePolicy` into the prompt, the policy sheet and the shared actions. Move the repeated steps of the browser tests into helpers.
- [x] 6.5 Run /assess-code-health on the changes since its previous run and fix critical findings.
