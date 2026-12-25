## Why

The app remembers language automatically. A **visitor** needs a way to control that preference and understand which technical uses continue regardless of the choice.

## What Changes

- Ask about personalization on first visit. Offer equally accessible Accept and Decline actions and a localized cookie policy. Explain that configured Sentry reporting starts by default and what it receives, including a session record per page load, the IP address and the visitor's activity. Name the marker TanStack Router keeps in session storage until the tab closes, a technical use that stops a reload loop when a route fails to load.
- Keep the policy available from every page. Let the **visitor** reverse either decision.
- Remember either decision locally without expiry. Only read and save the language preference after acceptance. Delete the preference on withdrawal.

## Capabilities

### New Capabilities

- `app/cookie-consent` covers the prompt, policy, remembered choices and changes of mind.

### Modified Capabilities

None. Language switching remains immediate.

## Below the Spec

- A unit test of language detection checks reads, writes and removal of the language key across decisions, including unavailable storage.
- A Playwright internals test checks cookies and browser storage against the policy and verifies configured Sentry traffic before a choice and after both outcomes. It also checks that another tab cannot restore a withdrawn preference and that a route that fails to load leaves only the reload marker.
- A unit test checks that the decision contains no expiry and that malformed values give no permission.

## Impact

App shell, translations, i18next detection, and browser fixtures change. Sentry startup follows ADR 0014. No backend changes or new services.

## Out of Scope

Adding tracking services or synchronizing choices across devices.

## Traceability

[Issue #674](https://github.com/jirikrucek/ricochet-app/issues/674) and [owner decisions](https://github.com/jirikrucek/ricochet-app/issues/674#issuecomment-8072734670).
