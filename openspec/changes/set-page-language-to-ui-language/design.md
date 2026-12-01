## Context

`src/lib/i18n.ts` initialises i18next with `i18next-browser-languagedetector` (order: `localStorage`, then `navigator`) and bundled resources. The language selector (`useLanguageSelection`) calls `i18n.changeLanguage`. Nothing reads the result into the document, so `index.html`'s static `<html lang="en">` is never updated.

Facts found while planning:

- i18next emits `languageChanged` for the detected language at the end of `init()`, and again for every `changeLanguage`. A handler registered before `init()` therefore sees both, whether `init()` completes synchronously (as it does with bundled resources) or later.
- A detected tag can be a region tag such as `cs-CZ` or an unsupported one such as `fr-FR`. `i18n.resolvedLanguage` is the language the interface is actually shown in, and `resolveSupportedLanguage()` in `src/locales/languages.ts` (the function the selector already uses) maps anything unsupported to `en`.

ADRs in force that touch this change:

- **ADR 0005:** the i18next setup lives in `src/lib/i18n.ts`, and the supported languages in `src/locales/languages.ts`. The change stays inside those two places.
- **ADR 0009:** E2E tests assert structure and attributes, never pixels. The page language is an attribute.

No ADR in force needs revisiting.

## Goals / Non-Goals

**Goals:**

- `document.documentElement.lang` equals the supported language code of the UI language from the first render after detection, and after every language change.

**Non-Goals:**

- `dir`, per-element `lang`, or changing `index.html`.

## Decisions

### 1. A `languageChanged` handler in `src/lib/i18n.ts`, registered before `init()`

```mermaid
flowchart LR
  selector["Language selector<br/>changeLanguage(code)"]
  detector["Language detector<br/>localStorage, navigator"]
  i18n[["i18next<br/>emits languageChanged"]]
  handler["syncDocumentLanguage<br/>(src/lib/i18n.ts)"]
  html[["document.documentElement<br/>lang attribute"]]
  selector --> i18n
  detector --> i18n
  i18n --> handler --> html
```

The handler writes `resolveSupportedLanguage(i18n.resolvedLanguage ?? i18n.language)` to `document.documentElement.lang`.

- **Why an event, not React state:** the attribute belongs to the document, and the event covers the detected language and every later change from one place, with no component to mount first. The first paint after detection is already correct.
- **Why before `init()`:** the initial `languageChanged` fires inside `init()`, which is synchronous with bundled resources. A handler registered after it, or in a `.then`, would depend on that timing.
- **Why `resolveSupportedLanguage`:** a detected `fr-FR` is shown in English, so the page language must say `en`, as the selector already does.
- **Alternative: a `useEffect` in the app shell.** Rejected: it runs after the first render, so the first paint has the wrong language, and it adds a React dependency to a document-level concern.

## Risks / Trade-offs

- [`languageChanged` carries a code the handler can't map] -> `resolveSupportedLanguage` falls back to `en`, the interface's own fallback.
- [No `document` in a non-browser environment] -> the app is a client-side SPA and `src/lib/i18n.ts` already depends on the browser through the detector; the unit tests run it in `jsdom`.

## Migration Plan

None: no data or configuration. Rolling back is reverting the handler.

## Open Questions

None.
