# ADR Review Manifest

- Status: completed
- Review date: 2027-01-02

## Review Summary

ADR review completed for this change. The [design](design.md) follows every in-force ADR.

## In-Force ADRs Reviewed

- ADR 0001 covers the stack, and ADR 0030 and 0031 cover the route and the query.
- ADR 0005 and 0008 cover translations and the flag artwork.
- ADR 0009 and 0011 cover what the tests assert and the data they use.
- ADR 0014 covers how a failed request is reported.
- ADR 0015 and 0034 cover the UI components and design tokens.
- ADR 0016, 0017 and 0024 cover the **module**, its layers, the mapping of rows, and the move of the surname function to **shared code**.
- ADR 0018 covers the **points**, which the app shows as stored.
- ADR 0019 covers the table, which has no sort, no selection and no other trigger to revisit that decision.
- ADR 0020 covers lists that can grow. The results of one **tournament** can't, so they have no pages.
- ADR 0038 covers releasing without a feature toggle.
- ADR 0006, 0021, 0022, 0025, 0029, 0032, 0033, 0035, 0036, 0039 and 0040 govern areas this change doesn't touch.

## New Durable ADRs Created

None - no major durable architectural decisions were introduced. Each decision in the [design](design.md) fails the first test of `/write-adr`: it is easy to reverse, since no stored data or interface outside the page depends on it.

## Standards and Guides Updated

- `docs/standards/project-structure-standard.md` names `formatTournamentDates` as its example of a **module**'s pure helper, because `formatSurname` is now **shared code**.
