# ADR 0039: Separate Technical Uses from Personalization

- Status: Accepted
- Created: 2026-12-25
- Updated: 2026-12-25

## Context

A **visitor** can switch languages without asking the app to remember a preference. The language detector runs before the first prompt appears, so a saved language can affect the page before anyone sees the choice.

The app also needs to remember a refusal to avoid asking on every visit. Configured Sentry reporting captures startup failures, including failures that prevent the prompt from appearing. A single switch for all three purposes would make declining personalization disable those technical functions.

## Decision

Classify each use by its purpose, whether it uses a cookie, another browser store or a network request.

- **Technical uses** run by default. These cover remembering either decision, the marker TanStack Router keeps in session storage so a route that fails to load reloads the page only once, and everything configured Sentry reporting sends: errors, performance traces, logs, a session record per page load and the IP address. The decision controls what the app may remember, so it must survive a refusal. [ADR 0014](ADR0014-report-client-errors-and-logs-to-sentry.md) governs reporting at startup.
- **Personalization** requires explicit approval. A **visitor** can change the language immediately. Reading or saving the language preference across visits requires approval before the first lookup or write, including during [i18next startup](ADR0005-adopt-frontend-localization-with-i18next.md).

Approval covers the purposes offered when the **visitor** chose. A saved approval for language persistence alone gives no permission to start using it for another purpose.

## Alternatives Considered

- Ask for one decision covering all uses. A refusal would either be forgotten or require an exception to the choice the prompt described. Waiting for acceptance would also lose startup diagnostics.
- Turn off Sentry's session records and IP address collection. The project keeps Sentry's full default reporting as technical diagnostics and names it in the policy instead.
- Save the language automatically when it changes. Switching languages to read the current page would also commit the preference for future visits.

## Consequences

The [Cookie Consent Standard](../standards/cookie-consent-standard.md) governs new uses and changes to existing ones. As more settings depend on a stored choice, changing its meaning can require migrating earlier decisions or asking again.
