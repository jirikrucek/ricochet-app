## Context

Each language except English is a file of its own, loaded when the **visitor** picks it. `changeLanguageOnceLoaded` in `src/app/layout/useLanguageSelection.ts` keeps the current language when the file fails to load, and says nothing. `TopNav` mounts two selectors: the one in the nav bar, always mounted and hidden below 744px, and the one in the menu **sheet**, mounted only while the menu is open. See the [proposal](proposal.md) for why this changes, and the [spec](specs/app/language-selection/spec.md) for the behavior.

## Goals / Non-Goals

**Goals:** tell the **visitor** at the selector they used, without covering the page for good or moving it, and keep a retry without a reload working.

**Non-Goals:** the proposal's Out of Scope.

## Decisions

### Flow

```mermaid
sequenceDiagram
    actor V as Visitor
    participant S as LanguageSelect
    participant H as useLanguageSelection
    participant I as i18next
    V->>S: picks Deutsch
    S->>H: onSelect('de')
    H->>H: clear the failed pick
    H->>I: load the German file
    alt loaded and still the latest pick
        H->>I: change the language
    else failed and still the latest pick
        H-->>S: failed pick is Deutsch
        S-->>V: message with Reload page and Close
    else a newer pick exists
        H->>H: ignore the result
    end
```

It is a dynamic view of one browser app. The only thing outside it is the web server the file comes from.

### The failed pick is shared by both selectors

Keep the failed pick at module level beside `latestPick`, read with `useSyncExternalStore`, the pattern `src/config/personalization.ts` uses. State inside each selector would be lost with the menu: a load that fails after the **visitor** closed the menu would say nothing. Lifting the state to `TopNav` would also work, but makes every caller of `LanguageSelect` pass it in.

### One message in the selector's own markup

`LanguageSelect` renders a `LanguageLoadError` under its trigger. From 744px up it is positioned absolutely under the trigger with the look of a **popover**; below, it is in the flow of the menu. The breakpoint alone tells the two apart, because the nav bar's selector shows only from 744px up and the menu only below it. A Base UI **popover** was rejected: it renders in a portal, so the hidden selector's message would show on a phone, and it takes focus and closes on an outside press, while this message must stay.

The message has `role="alert"`, as `ListLoadError` has, so screen readers announce it when it appears. Closing it removes the button that had focus, so focus moves to the selector's trigger.

### Texts

The message's text and close label are new keys. The reload button uses the existing `errors.reload`. The language's name comes from `languageMetadata`, as ADR 0006 says.

### Test seams

`useLanguageSelection` and `LanguageSelect` in unit tests with a stubbed translation backend, for races and shared state, which miss layout and real module loading. The built app in Playwright with the language file's request failing, for everything the spec states.

## Risks / Trade-offs

- [A browser remembers a failed import, so choosing again fails too] → the message asks for a reload, which always asks for the file again.
- [The reload button on a dropped connection leads to the browser's error page] → it happens only when the **visitor** presses it, as the owner accepted.
- [The box covers part of the page] → it can be closed.

## Migration Plan

Deploys with the app. Rolling back the deploy removes the message. Nothing is stored.

## Open Questions

None. No in-force ADR needs revisiting.
