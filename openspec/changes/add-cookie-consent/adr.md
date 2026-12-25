# ADR Review Manifest

- Status: completed
- Review date: 2026-12-25

## Review Summary

The [design](design.md) keeps configured Sentry startup independent of the language preference. The [approved scope](proposal.md#traceability) explains why. ADR 0005 permits browser persistence and leaves the conditions for saving a language to the app.

## In-Force ADRs Reviewed

- ADR 0001 covers the browser app and test stack.
- ADRs 0005 and 0006 cover language detection, translation resources and selector labels.
- ADRs 0009 and 0011 cover browser assertions and local test data.
- ADR 0014 covers reporting before render.
- ADRs 0015 and 0034 cover the policy sheet and design tokens.
- ADRs 0016 and 0024 cover ownership of the shell and library setup.
- ADR 0030 covers the root layout shared by routes.

## New Durable ADRs Created

None. The change introduces no major durable architectural decision.

1. Reversal cost is low. The detector and cache can be replaced locally without changing services or schemas.
2. The reason for checking permission before initialization could surprise a maintainer. The design explains the startup order.
3. The trade-off is real. Checking only at render time is simpler but allows an earlier preference read. The app checks at the storage boundary instead.
