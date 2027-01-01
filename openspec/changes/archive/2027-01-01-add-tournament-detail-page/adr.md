# ADR Review Manifest

- Status: completed
- Review date: 2027-01-01

## Review Summary

ADR review completed for this change. The [design](design.md) follows every in-force ADR.

## In-Force ADRs Reviewed

- ADR 0001 covers the stack, and ADR 0030, 0031 and 0032 cover the route, the query and the overview's view in the URL.
- ADR 0005 and 0008 cover translations and the flag artwork.
- ADR 0009 and 0011 cover what the tests assert and the data they use.
- ADR 0014 covers how a failed request is reported.
- ADR 0015 and 0034 cover the UI components and design tokens.
- ADR 0016, 0017 and 0024 cover the **module**, its layers and the mapping of rows.
- ADR 0018 covers the constraints that live in the database.
- ADR 0019 and 0020 cover the table whose names become links.
- ADR 0038 covers releasing without a feature toggle.
- ADR 0039 covers what may be stored in the browser.
- ADR 0006, 0021, 0022, 0025, 0029, 0033, 0035, 0036 and 0040 govern areas this change doesn't touch.

## New Durable ADRs Created

None - no major durable architectural decisions were introduced. Keeping the view to return to in the history entry fails a test of `/write-adr`: it is easy to reverse, since it touches one link, one read and no stored data. The same holds for the number in the URL while the app has no other detail page. The [design](design.md) holds the alternatives.

## Standards and Guides Updated

None needed.
