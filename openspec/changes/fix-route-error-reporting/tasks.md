## 1. Slice: route render errors reach the app's boundary

- [x] 1.1 Add `createAppRouter` in `src/lib/createAppRouter.ts` (the route tree and an optional history in, the router out, with today's configuration) and make `router` in `src/router.tsx` its result. Give `AppProviders` a `router` prop and pass the singleton from `src/main.tsx`. No behaviour changes yet.
- [x] 1.2 Write the failing unit test `src/app/AppProviders.unit.test.tsx`: render `AppProviders` with a router made by `createAppRouter` whose only route component throws, with the language set to Czech and a Sentry client whose `beforeSend` collects events (no default integrations, so Dedupe can't hide a second report). Assert the Czech title and **Obnovit stránku** button are shown and exactly one event was collected. Confirm it fails on today's code.
- [x] 1.3 Set `disableGlobalCatchBoundary: true` in `createAppRouter`. Make 1.2 pass.
- [x] 1.4 Add the E2E test `tests/e2e/app/unexpected-errors.spec.ts`, titled after the scenario "A render error shows the fallback and is reported" inside the describe "A page that fails to render shows a translated fallback": with `test.use({ locale: 'cs-CZ' })`, make the page's render fail on purpose, open `/players`, and assert the Czech fallback and exactly one report to the Sentry envelope endpoint. Confirm it fails with 1.3 reverted.
- [x] 1.5 Run `npm run spec:coverage` and confirm it passes in both directions.
- [x] 1.6 Reproduce the issue's steps in a production build with the Czech language: the E2E test of 1.4 does, on the `vite preview` build with `cs-CZ`: `/players` shows the Czech title and the **Obnovit stránku** button.
- [x] 1.7 Run `/code-health` on this slice alone, with `HEAD` as the fixed point, and fix its critical findings before the slice is committed.

## 2. Wrap-up

- [ ] 2.1 Run `openspec validate fix-route-error-reporting --type change --strict`.
- [ ] 2.2 Run the branch check from `AGENTS.md`.
