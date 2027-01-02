# NFR Standard

A **non-functional requirement (NFR)** says how well the app works, such as how fast or how accessible it is, not what it does. This standard lists every NFR with what measures it, so one without a target or a measure is easy to see.

## NFRs

| NFR | Target | Measured by | Runs | On failure |
| --- | --- | --- | --- | --- |
| **First-load size** | `BUDGET_BYTES` in [`checks/bundleSize.ts`](../../checks/bundleSize.ts) | `npm run bundle:check` | On each PR | A required PR check fails |
| **Page speed** (LCP and INP) | [Performance targets](observability-standard.md#performance-targets) | The [Web Vitals alerts](../guides/observability-guide.md#web-vitals-alerts) in Sentry | In Production | A ticket alert |
| **Route code and language loading** | When they load: [`route-code-preload.spec.ts`](../../tests/e2e/internals/route-code-preload.spec.ts) and [`language-loading.spec.ts`](../../tests/e2e/internals/language-loading.spec.ts). How many loads may fail: [Chunk-load alert](../guides/observability-guide.md#chunk-load-alert) | When they load: those tests, in `npm run test:e2e`. Failed loads: that alert, in Sentry | The tests on each PR, the alert in Production | A required PR check fails, or a ticket alert |
| **Accessibility** | [E2E accessibility](testing-standard.md#e2e-accessibility) | `npm run test:e2e` and `npm run lint` | On each PR | A required PR check fails |
| **Access control** | [Row-Level Security](security-standard.md#row-level-security) | `npm run test:integration`, for what [`rowLevelSecurity.integration.test.ts`](../../src/db/rowLevelSecurity.integration.test.ts) and the `access.integration.test.ts` of each **module** that has one (`src/modules/*/data-access/api/access.integration.test.ts`) check. The section's other rules rest on review | On each PR | A required PR check fails |
| **Dependency security** | [Stale Dependabot alerts](../guides/github-automation-guide.md#stale-dependabot-alerts) | The `stale-alerts` job of [`update-dependencies.yml`](../../.github/workflows/update-dependencies.yml) | On a schedule | The workflow run fails |
| **Module boundaries** | [Import rules](project-structure-standard.md#import-rules) | `npm run lint` | On each PR | A required PR check fails |
| **Availability** | [Availability target](#availability-target) | The [uptime monitor](../guides/observability-guide.md#uptime-monitor) in Sentry, which checks the main page on Vercel. A Supabase outage isn't measured, an accepted gap: Sentry's plan includes one monitor, and the owner chose the main page for it | In Production | A page alert |
| **Scale** | [Scale target](#scale-target) | Nothing, an accepted gap: the target is far below the list size at which [ADR 0020](../adr/ADR0020-lists-are-filtered-sorted-and-paged-in-the-backend.md) expects to need another design | Never | Nothing |

## Targets stated here

These two targets have no other home.

### Availability target

Production is up 99% of the time over 30 days, so it is down for at most 7.2 hours. It is up when a **visitor** can open the **player overview** and see **players**, which needs both Vercel and Supabase.

### Scale target

Every other target in the table holds with up to 1,000 **players**.

## Rules

Nothing enforces these rules.

- **A change that adds an NFR, or changes a target or its measure, updates its row.** The table is the only place that shows every NFR, so a row left behind hides a gap.
- **A target stated in another file is linked, never repeated.** Only a target with no other home is stated in this standard.
- **A row names a measure only when it exists.** Look an alert up in Sentry before naming it: a doc can describe an alert nobody has created.
- **A row that nothing measures links a follow-up issue or says why the gap is accepted.**
