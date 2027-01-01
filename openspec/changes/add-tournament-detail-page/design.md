## Context

The [proposal](proposal.md) adds a page for one **tournament**. The `tournaments` table already holds the exact dates, the **venue**'s name and its map link, and every **visitor** can read them. The tournaments **module** has one **feature**, the **tournament overview**, whose view lives in the URL's search params (ADR 0032).

## Goals / Non-Goals

**Goals:**

- Meet the [tournament detail page spec](specs/tournaments/tournament-detail-page/spec.md) without a migration.
- Keep the page's URL the same for everyone who shares it.

**Non-Goals:**

- A generic detail page for other **modules**.
- Any change to how the **tournament overview** lists, sorts, filters or pages.

## Decisions

### Components

Lightweight C4 component view.

```mermaid
flowchart TD
    V[Visitor] --> O["/tournaments route"]
    V --> D["/tournaments/$tournamentId route"]
    subgraph App[Tournaments module]
        O --> TO[tournament-overview feature]
        D --> TD[tournament-detail feature]
        TO -->|link, with the view in the history entry| TD
        TD -->|link back to that view| TO
        TD --> Q[useTournament and fetchTournament]
    end
    Q -->|PostgREST, one row by id| T[(tournaments)]
    TD -->|link in a new tab| G[Google Maps]
```

- The two features never import each other. The view they hand over is a type and a check in the **module**'s `domain/`.
- RLS on `tournaments` already lets every **visitor** read the row.

### The stored number identifies a tournament in the URL

`/tournaments/17` uses the table's `id`. The data script updates existing rows by name and start date, so a second run keeps the numbers.

A readable name was rejected: a name repeats every year, so it would need a unique column of its own, and renaming a **tournament** would break shared links.

The **feature** reads the number strictly: digits only, no leading zero, and a safe integer. Anything else shows the missing state and sends no request, since Postgres would answer a malformed number with an error.

### The view to return to travels in the history entry

The link on the **tournament overview** puts the current search params into the history entry's state, and the link back reads them from there. The state survives a reload and is absent in a new tab or from a shared link, where the way back is the default view. What is read is checked with the overview's own search schema, whose fields each fall back to their default.

Alternatives considered:

- The view in the detail page's search params. Rejected: one **tournament** would have many URLs, and a shared link would carry the sender's **filters**. ADR 0032 puts shareable view state in the URL, and this isn't meant to be shared.
- Calling the browser's Back from the link. Rejected: from a shared link it would leave the app, and it isn't a real link.
- Memory or session storage. Rejected: memory is lost on a reload, and session storage needs its own clean-up.

The history entry isn't a cookie or browser storage that the Cookie Consent Standard classifies. It holds only what the URL of the previous entry already holds.

### A missing tournament is an answer, not an error

`fetchTournament` returns `null` when no row has the number. The query then succeeds, so nothing is retried or reported to Sentry, and the page shows its missing state. A failed request still throws with its HTTP status, as the lists do.

### A type of its own for the details

`TournamentDetail` extends the overview's `Tournament` with the **venue**'s name and map link. The overview's function doesn't return them, so making them optional on one type was rejected. The schema accepts only an `https` link, which repeats the database's constraint where the link is rendered.

### Dates on one line

`Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).formatRange(start, end)` gives one range, and one date when both are equal. Czech ranges come out with the month as a number. Building the text by hand to avoid that was rejected, because each language has its own rules.

### What is reused

The error state is the lists' `ListLoadError`, and the flag is the shared `Flag`, since the country's name stands beside it and needs no tooltip. The page has its own small loading state, because the lists' one stands for a full page of rows, and this page has a heading and three facts.

## Risks / Trade-offs

- [The database accepts any `https` map link, not only Google Maps] → A person loads the links by hand, and those in the data script lead to Google Maps.
- [`formatRange` differs between browser versions in spaces or dashes] → The tests compare with whitespace normalized, as they do for the overview.
- [Deleting and loading a **tournament** again gives it a new number] → The script updates rows instead of deleting them.
- [The page scrolls to the top on the way back too] → The router does that on every change of page today. The **visitor** gets their view back, not their scroll position.

## Migration Plan

No migration and no new data. To roll back, revert the Vercel deployment.

## Open Questions

None.
