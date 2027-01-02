# ADR Review Manifest

- Status: completed
- Review date: 2027-01-02

## Review Summary

ADR review completed for this change. The [design](design.md) follows every in-force ADR.

## In-Force ADRs Reviewed

- ADR 0001 covers the stack, and ADR 0030, 0031 and 0032 cover the route, the query and the view in the URL.
- ADR 0005 and 0008 cover translations and the flag artwork.
- ADR 0009 and 0011 cover what the tests assert and the data they use.
- ADR 0014 covers how a failed request is reported.
- ADR 0015 and 0034 cover the UI components and design tokens.
- ADR 0016, 0017 and 0024 cover the **module**, its layers and the mapping of rows.
- ADR 0018 asks for integrity, which the series table's constraints keep, and for ranking **points** in the backend, where the function calculates them.
- ADR 0019 covers the table. Several sortable columns are one of its revisit triggers: the owner kept the decision, and the ADR notes it.
- ADR 0020 covers sorting and paging in the backend.
- ADR 0021 and 0022 cover the **filters**, which keep their behavior.
- ADR 0038 covers releasing without a feature toggle.
- ADR 0040 covers how the migration reaches Preview and Production.
- ADR 0006, 0025, 0029, 0033, 0035, 0036 and 0039 govern areas this change doesn't touch.

## New Durable ADRs Created

None. Three decisions were tested with `/write-adr` and need none:

1. **The ranking is calculated on each request**: fails "hard to reverse", since a later migration can store it without changing the app.
2. **The ranking date is a parameter**: fails "hard to reverse" too.
3. **A table of tournament series**: fails "hard to reverse" too, since one migration can drop the column and the table, and nothing in the app reads them.

The [design](design.md) holds the alternatives of each.

## Standards and Guides Updated

The Design System Standard's list of numeric widths and the List Filters Standard's wording on the sort, which this change made incomplete.
