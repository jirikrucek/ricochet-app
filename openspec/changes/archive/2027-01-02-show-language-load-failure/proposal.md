## Why

In a tab left open across a deploy, a **visitor** who picks a language that hasn't loaded yet sees nothing happen, because the file it needs is gone from the server. The language selector seems broken, and nothing says that reloading the page fixes it.

## What Changes

- When a picked language fails to load, show a message at the language selector the **visitor** used: a small box under it in the nav bar, and text under it in the phone menu. It names the language, asks the **visitor** to reload the page and choose it again, and has a "Reload page" button and a close button.
- The page stays as it was, in its current language, and doesn't reload on its own.
- The message has no timer. It stays until the **visitor** chooses a language again or closes it.
- The cookie policy says that a page that fails to load is reloaded once, instead of "part of the app", because a language that fails to load causes no reload.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app/language-selection`: the **visitor** is told when a chosen language can't load and what to do. The interface changes once the chosen language has loaded.

## Below the Spec

1. An older pick that fails after the **visitor** has picked another language shows no message: a unit test of `useLanguageSelection`.
2. Both mounted selectors share the message, so one that arrives after the menu was closed is there when it opens again: a unit test of `LanguageSelect`.
3. A language that fails to load causes no reload and leaves no reload marker, as the cookie policy now says: an **internals test** in `tests/e2e/internals/cookie-consent.spec.ts`.

## Impact

`src/app/layout/` (the language selection hook, the selector and a new message component), the texts in all six files in `src/locales/`, and `DESIGN.md`, which lists the elevated surfaces. No new dependency, no backend change, and no new storage or reporting: a failed language file already reaches Sentry as a `failure: chunk-load` warning.

## Out of Scope

1. What happens when the **visitor**'s language fails to load at startup: the app shows English.
2. Keeping the files of earlier deploys on the server.
3. Reloading the page automatically when a picked language fails to load.
4. Remembering the failed pick across the reload, which needs approval for personalization (ADR 0039).

## Traceability

[Issue #807](https://github.com/jirikrucek/ricochet-app/issues/807) and the [owner's answer](https://github.com/jirikrucek/ricochet-app/issues/807#issuecomment-8310340841) to show a message. The owner settled its place, wording, buttons and lifetime in the planning session on 2027-01-02.
