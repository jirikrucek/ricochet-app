## Why

The **tournament overview** shows only a **tournament**'s name, month and **host country**, so that the list fits a phone. A **visitor** who finds a **tournament** still can't tell which days it takes place or where to go, although both are stored.

## What Changes

- Add a **tournament detail page** for each **tournament** at `/tournaments/<number>`, where the number is the one the **tournament** is stored under. It shows the name, the exact dates on one line, the **venue** and the **host country**, with its flag and its name.
- Link the **venue**'s name to its place in Google Maps, in a new tab.
- Turn each name on the **tournament overview** into a link to its page.
- Add a "Back to tournaments" link that returns to the sort, **filter** and page the **visitor** left.
- Show a loading state, an error with Retry, and a message for a **tournament** that doesn't exist.

## Capabilities

### New Capabilities

- `tournaments/tournament-detail-page`: shows one **tournament** with its exact dates and **venue**, and leads there from the **tournament overview** and back.

### Modified Capabilities

None. The **tournament overview** still lists, sorts, filters and pages as its spec says. The new spec covers the link from its rows.

## Below the Spec

1. **Retry**: a **tournament** request that fails with HTTP 503 is retried. Proven by a unit test in `fetchTournament.unit.test.ts` that the error carries the HTTP status, and by the query client's own test that it retries a 503.
2. **Checked data**: a stored row that doesn't fit, such as a map link that isn't `https`, is refused instead of rendered. Proven by `toTournamentDetail.unit.test.ts`.
3. **Impossible numbers**: an address whose last part can't be a stored number sends no request. Proven by `TournamentDetail.unit.test.tsx`.
4. **A remembered view that doesn't fit**: the way back falls back to the default view. Proven by `overviewReturn.unit.test.ts`.

## Impact

- **App**: a new route, a new **feature** in the tournaments **module** with its request and types, a link in the **tournament overview**'s table, and the six locale files.
- **Database**: no migration. Every **visitor** can already read the columns.
- **Seed data**: one **tournament** becomes a one-day one, so a test can show a single date.
- **Glossary**: a new term, **tournament detail page**.
- **Dependencies**: none added.

## Out of Scope

1. Results, draws, and which **players** took part.
2. An embedded map.
3. Adding or editing **tournaments** in the app.
4. A browser tab title per **tournament**. Every page has the app's title today.
5. Moving keyboard focus after a change of page. No page does it today.
6. A readable name in the URL instead of the number.

## Traceability

[Issue #786](https://github.com/jirikrucek/ricochet-app/issues/786). In the planning session the owner chose the number in the URL, the view kept outside the detail page's URL, one line for the dates, the country's name beside its flag, the new tab for Google Maps, and one message for every address without a **tournament**.
