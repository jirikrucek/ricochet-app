# ADR 0038: No Feature Toggles for Now

- Status: Accepted
- Created: 2026-12-25
- Updated: 2026-12-26

## Context

A feature toggle, also called a feature flag, is a condition in the code that configuration switches, so one build can behave in two ways. [Feature Toggles](https://martinfowler.com/articles/feature-toggles.html) on martinfowler.com names four kinds, each for a problem of its own:

| Kind | Problem it solves |
| --- | --- |
| Release toggle | Unfinished work is merged and deployed, and stays hidden until it is released |
| Experiment toggle | Two behaviours are compared on separate groups of **visitors** |
| Ops toggle | An operator turns a behaviour off in the running app without a deploy |
| Permissioning toggle | Only some **visitors** get a behaviour |

The app has none. The vendored `shipping-and-launch` skill, which `/assess-production-readiness` loads as its launch lens, recommends a feature flag for every feature as a kill switch, so a run of that lens can ask for one.

These facts, as of this ADR's date, decide the question:

- Branches are short-lived. Of the 60 pull requests merged last before this ADR, 56 were merged within an hour of being opened, and the other four within four hours.
- Vercel builds a Preview deployment for every pull request, on a Supabase project that holds the **public production data** (ADR 0040), so a change is seen running before it is merged.
- Reverting the Vercel deploy brings the previous frontend back ([Deployment Guide](../guides/deployment-guide.md#rolling-back)).
- The app has one **module** with **features**, players. The tournaments **module** is one route that shows a heading.
- The app has no sign-in and no product analytics. It reports only errors, traces and logs, to Sentry (ADR 0014).
- A migration reaches Production when its pull request is merged, before the frontend that needs it (ADR 0040). A toggle in the client doesn't change that.

## Decision

The app uses no feature toggle of any of the four kinds: `src/` has no toggle point, the repository has no toggle configuration, and the stack has no flag service.

- **Unfinished work** stays on its branch and its Preview deployment. No configuration hides merged work from **visitors**.
- **A bad release** is undone by reverting the Vercel deploy, as the Deployment Guide's [Rolling back](../guides/deployment-guide.md#rolling-back) says.

`isPreviewEnvironment()` in `src/config/environment.ts` is not a feature toggle. It labels a Preview deployment with a badge, and shows or hides no **feature**.

Weigh the decision again when one of these holds. A decision to adopt feature toggles then is a new ADR that supersedes this one.

1. A **feature** has to be merged in several pull requests while Production hides it. The tournaments **module** is a candidate.
2. The app has sign-in, and a **feature** that only some **visitors** may use.
3. The app has enough **visitors**, and a way to measure what they do, for an experiment to answer a question.

## Alternatives Considered

- Release toggles as build-time constants kept in source control, one per unfinished **feature**. Rejected: no branch lives long enough to need one, and each toggle costs a second change that removes it, and a second behaviour to test until then.
- A hosted flag service that switches toggles at run time. Rejected: it adds a dependency and a request to a host that the Content Security Policy in `vercel.json` doesn't allow, for experiments and kill switches the app has no use for yet.
- Hiding an unfinished **feature** in Production with `isPreviewEnvironment()`. Rejected: it is a release toggle with no name and no removal date, and a Preview deployment would then show behaviour that a merge doesn't release, so its review would no longer show what Production gets.
- A feature flag for every **feature** as a kill switch, as the vendored `shipping-and-launch` skill recommends. Rejected: reverting the Vercel deploy already takes a bad frontend back, and a flag can't take back a migration.

## Consequences

- Positive: every commit on `main` has one behaviour, so the specs, the tests and a Preview deployment each show what that commit does in Production.
- Positive: no toggle outlives its use, since there is none to remove.
- Negative: a deploy is a release. A merged change reaches every **visitor** at once, with no gradual rollout.
- Negative: one **feature** can't be turned off alone. Reverting the deploy takes back every frontend change merged since, and leaves an applied migration in place.
- Negative: a **feature** too large for one pull request has to be cut into parts that can each be shown to **visitors**, or wait on a long-lived branch.
- Follow-up: a finding of the launch lens that asks for a feature flag is answered with this ADR. Changing the vendored skill is not part of this decision.

## Notes

- A permissioning toggle decides access, which ADR 0018 places in the backend. A later decision to adopt one keeps that decision there.
