// The options every router of the app is created with. The router's own catch
// boundary is off, so a route's render error reaches AppErrorBoundary: the
// translated fallback and the report to Sentry (ADR 0014). No onCaughtError
// handler is set: Sentry.ErrorBoundary already reports what it catches, so a
// handler would report each error twice. AppProviders.unit.test.tsx guards it.
export const appRouterOptions = {
  disableGlobalCatchBoundary: true,
} as const;
