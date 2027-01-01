E2E tests go to `tests/e2e/tournaments/`. Each is titled with its scenario, inside a `describe` titled with its requirement. In every slice the tests are written first and seen to fail.

## 1. Open a tournament and see its details

- [x] 1.1 Make "Aspen Open" a one-day **tournament** in `supabase/seed.sql`, and add that fact to the seed integration test. The **venue** of "Amber Open" is checked by 1.3.
- [x] 1.2 Write the failing unit tests: the date range in each language and for one day, the strict reading of the number, the row mapper with a map link that isn't `https`, and the HTTP status on a failed request's error.
- [x] 1.3 Write the failing integration test of `fetchTournament`: a seeded **tournament** with its **venue**, and `null` for an unknown number.
- [x] 1.4 Write the failing component test: an address that can't be a stored number sends no request.
- [x] 1.5 Write the failing E2E tests of "Tournament detail page shows one tournament", "Tournament detail page shows loading, error, and missing states" and "Tournament detail page is translated into every supported UI language".
- [x] 1.6 Build the **feature**: the domain type, `fetchTournament`, `useTournament`, the route, the page with its states and a plain link back, and the link on the **tournament overview**. Translate its text into the six languages.
- [x] 1.7 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 2. Open the venue in Google Maps

- [ ] 2.1 Write the failing E2E tests of "Venue links to its place in Google Maps".
- [ ] 2.2 Turn the **venue**'s name into a link to a new tab, with an icon and the translated note for screen readers.
- [ ] 2.3 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 3. Return to the view the visitor left

- [ ] 3.1 Write the failing tests: E2E for "Visitor can return to the tournament overview they left", and unit for a remembered view that is absent or doesn't fit.
- [ ] 3.2 Put the view into the history entry on the **tournament overview**'s links, and read it for the link back.
- [ ] 3.3 Run /assess-code-health on this slice alone with `HEAD` as the fixed point, before committing it, and fix its critical findings.

## 4. Final checks

- [ ] 4.1 Look at the page in a browser at 320px and 1000px, in English and Czech.
- [ ] 4.2 Run `openspec validate add-tournament-detail-page --type change --strict` and `npm run spec:coverage`.
