import * as Sentry from '@sentry/react';

const dsn = import.meta.env.VITE_SENTRY_DSN;

export const sentryEnabled = Boolean(dsn);

// No-ops (capture calls become silent) when VITE_SENTRY_DSN is unset, so local
// dev and unit and integration tests, which have no DSN configured, don't need
// special-casing.
// The router is passed in so traces are named by route pattern
// (/tournaments/$tournamentId) rather than raw URL.
export function initSentry(
  router: Parameters<typeof Sentry.tanstackRouterBrowserTracingIntegration>[0],
) {
  if (!dsn) {
    return;
  }

  Sentry.init({
    dsn,
    // Vercel builds Preview and Production alike, so MODE is production in
    // both. VITE_VERCEL_ENV tells them apart, and is empty outside Vercel.
    environment: import.meta.env.VITE_VERCEL_ENV || import.meta.env.MODE,
    // The deployed commit, set at build time from Vercel's VERCEL_GIT_COMMIT_SHA,
    // so an error names the deploy it came from. Empty outside Vercel.
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
    integrations: [Sentry.tanstackRouterBrowserTracingIntegration(router)],
    tracesSampleRate: 1.0,
  });

  // After a deploy, a tab still running the previous build asks for a route chunk
  // the new deployment no longer has. TanStack Router reloads the page once and
  // reports nothing, so this is the only report of it. Vite rethrows the error
  // unless the event is cancelled, so don't call preventDefault(): the router's
  // reload depends on that rethrow. A language file that fails to load (i18n.ts)
  // fires the event too, and the rethrow is what makes i18next show English.
  window.addEventListener('vite:preloadError', (event) => {
    Sentry.captureException(event.payload, {
      level: 'warning',
      tags: { failure: 'chunk-load' },
    });
  });
}

export { Sentry };
