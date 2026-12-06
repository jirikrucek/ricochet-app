# ADR 0033: Forms Use React Hook Form with Zod Validation

- Status: Accepted
- Created: 2026-12-06
- Updated: 2026-12-06
- Supersedes: ADR 0002

## Context

The app has forms, such as the **filters panel** today, and player management and tournament setup later. Their input needs checking at run time, and the checked values need a TypeScript type that matches the check.

ADR 0002 bundled this decision with six others. One of them, the seam between the UI and the backend, changed (ADR 0017), so ADR 0002 is superseded and each of its decisions that still needs an ADR has its own. This ADR restates the forms decision, which is unchanged.

## Decision

- Use React Hook Form for form state.
- Use Zod schemas for runtime validation and static type inference, connected to the form with `zodResolver` from `@hookform/resolvers`.

## Alternatives Considered

- Formik with Yup. Rejected: viable, but slower and less convenient with this stack than React Hook Form with Zod.

## Consequences

- Positive: one schema gives both the runtime check and the type of the validated values.
- Negative: Zod also validates search params and defines **domain types**, so swapping it for another validation library would reach far beyond forms.
