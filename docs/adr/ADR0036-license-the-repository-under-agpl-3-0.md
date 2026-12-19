# ADR 0036: License the Repository under AGPL-3.0

- Status: Accepted
- Created: 2026-12-19
- Updated: 2026-12-19

## Context

The repository is public and had no license, which gave nobody permission to reuse its code. The maintainer wants to allow reuse, on the condition that anyone who uses the code keeps their modifications open to others.

The app is a web app, so someone can offer a modified version to users by hosting it, without handing them a copy of its server-side code, such as the database migrations and functions.

## Decision

License the repository's own code under the GNU Affero General Public License version 3 only (`AGPL-3.0-only`). [LICENSE](../../LICENSE) holds the text, and `package.json` declares it. Third-party code and assets keep their own licenses.

## Alternatives Considered

- A permissive license, such as MIT or Apache-2.0. Rejected: it lets others keep their modifications closed.
- GPL-3.0. Rejected: it asks for source when a copy of the program is passed on, not when a modified version is only run as a service, so server-side changes could stay closed.

## Consequences

- Positive: whoever passes on a modified version, or lets others use it over a network, must offer them its source under the same license.
- Negative: source is owed only to those who receive or use a modified version, so it needn't be published or sent back to this repository, and private use owes nothing.
- Negative: some organizations don't use AGPL code, so they won't reuse or contribute to this one.
- Negative: hard to reverse. Copies already released stay available under AGPL-3.0, and the repository has no contributor agreement, so once it includes others' contributions, changing the license needs each contributor's consent.
- Negative: every dependency needs a license that may be combined with AGPL-3.0. `npm run licenses:check` checks the ones the lockfiles declare ([Dependencies Guide](../guides/dependencies-guide.md#licenses)).
