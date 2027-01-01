# ADR Review Manifest

- Status: completed
- Review date: 2027-01-01

## Review Summary

ADR review completed for this change. The [design](design.md) follows every in-force ADR.

## In-Force ADRs Reviewed

- ADR 0001 covers the stack, and ADR 0030, 0031 and 0032 cover the route, the queries and the view in the URL.
- ADR 0005 and 0008 cover translations and the flag artwork.
- ADR 0009 and 0011 cover what the tests assert and the data they use.
- ADR 0014 covers how a failed request is reported.
- ADR 0015 and 0034 cover the UI components and design tokens.
- ADR 0016, 0017 and 0024 cover the new module, the moves to shared code and the mapping of rows.
- ADR 0018 covers the constraints that live in the database.
- ADR 0019, 0020, 0021 and 0022 cover the table, sorting and paging in the backend, and the filters.
- ADR 0038 covers releasing without a feature toggle.
- ADR 0040 covers how the migrations and the data reach Preview and Production.

## New Durable ADRs Created

None. The shared enum for country codes was considered, and the owner questioned its ADR. It fails two of the three tests of `/write-adr`: it is easy to reverse, and an enum for a fixed list surprises nobody. The [design](design.md) holds the alternatives.

## Standards and Guides Updated

- The List Filters Standard names where the shared filters component lives now.
- The Design System Standard names the files the flag and the column width moved to.
- The Project Structure Standard says where a flow hook that two modules share goes.
- The Testing Guide and the Deployment Guide name the moved files.
