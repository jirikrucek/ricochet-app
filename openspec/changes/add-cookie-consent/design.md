## Context

The [proposal](proposal.md) limits the choice to personalization. Today `src/lib/i18n.ts` lets the language detector read and cache `i18nextLng` during initialization. A prompt rendered later cannot prevent that first access. In contrast, `src/main.tsx` already starts configured Sentry reporting before render, as ADR 0014 requires.

## Goals / Non-Goals

**Goals**

Give a **visitor** immediate language switching, an informed choice on first visit and a way to change it on every page. Follow the [consent scenarios](specs/app/cookie-consent/spec.md) across reloads.

**Non-Goals**

Cross-device synchronization, new reporting services and server-side consent records.

## Decisions

### Browser and service boundaries

```mermaid
flowchart TD
    V[Visitor] --> A[Ricochet app]
    A -->|When configured, before first render| S[Sentry errors, performance, logs, session records and IP address]
    A --> D{Saved personalization choice}
    D -->|No choice| P[Show prompt and use browser language]
    D -->|Declined| B[Use browser language]
    D -->|Accepted| L[Use saved language if available]
    P --> C[Cookie policy and controls]
    B --> C
    L --> C
    C -->|Accept| Y[Remember acceptance and save current language]
    C -->|Decline or withdraw| N[Remember refusal and delete saved language]
```

- The browser stores the decision locally with no expiry. Sentry receives configured diagnostics independently of this decision. The SDK defaults that send a session record per page load and ask Sentry to infer the IP address stay on as technical uses, and the policy names them.
- The language selector changes the interface immediately. Withdrawal keeps the displayed language until the next load.
- The diagram assumes working storage and a supported browser language. An unsupported language falls back to English.

### Check permission where language detection reads and writes

Keep decision storage in `src/config/`, as a setting the visitor chooses, where the i18next setup in `src/lib/` can import it. Keep the language preference in `src/lib/`, as the adapter i18next calls: the setup listens for a saved decision, then saves or removes the language. Any module may read the decision, but only the consent UI in `src/app/` records one, and ESLint rejects a named import of `saveDecision` in any other layer. Replace the unconditional local storage detector and cache with a consent-aware detector and cache, retaining navigator detection. A conditional check only at startup would miss changes during the page lifetime.

Use one separate local storage key with explicit accepted and declined values. Treat missing and invalid values as undecided. Check permission before reading the language key and before every write. Ignore and remove legacy preferences without permission. On acceptance save the current resolved language, including a selection made before the decision. On decline record refusal and remove only the language key. Notify the shell in the current document and listen for storage changes from other tabs. Recheck permission on each write so a stale tab cannot repopulate the preference after withdrawal.

### Put the choice in the shared layout

Use an in-flow prompt in `AppLayout` so the language selector and page stay usable. Open the same localized policy sheet from the prompt and `AppFooter`. Use the existing Base UI sheet with an accessible title, keyboard dismissal and focus return. Closing the sheet leaves the decision alone. A choice removes the prompt, so a choice made in it, or in the sheet it opened, moves focus to the page content that follows it. Provide equally prominent actions and a clear current choice. Use translation keys for each supported locale and describe storage and reporting from observed browser behavior.

## Risks / Trade-offs

- Storage blocked or full → keep the decision in page memory until another tab saves a later one, continue language switching and explain how to clear site data if an earlier choice survives reload. Guard storage access and handle removal failures without crashing.
- Earlier tabs may hold outdated state → test withdrawal with two tabs and a later language change in the other tab.
- The SDK can change its storage behavior → inspect cookies, storage and locally intercepted Sentry envelopes in a configured browser run before publishing the policy.

## Migration Plan

Deploy with the app. Existing browser profiles start undecided unless they have a valid decision. No database migration is needed. Rolling back restores unconditional language caching, so verify the previous build’s behavior before rollback.

## Open Questions

None. The approved flow preserves the current Sentry startup decision.
