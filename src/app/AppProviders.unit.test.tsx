import { createMemoryHistory, createRootRoute } from '@tanstack/react-router';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/lib/i18n';
import { Sentry } from '@/lib/sentry';
import { AppProviders } from './AppProviders';

// The app's router loads its route tree, which loads supabaseClient.ts, and that
// throws without these two variables.
vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_unit');
const { router } = await import('@/router');

function Broken(): never {
  throw new Error('route render failed');
}

// The app's own router, with only its route tree and history replaced, so the
// options it was created with in src/router.tsx still apply.
function routerWithBrokenRoute() {
  router.update({
    // The app's router is typed with its generated route tree, which this one
    // is not.
    routeTree: createRootRoute({
      component: Broken,
    }) as unknown as typeof router.routeTree,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  return router;
}

describe('AppProviders', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('cs');
    // React logs a caught render error to the console; the test expects one.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(async () => {
    cleanup();
    vi.restoreAllMocks();
    await Sentry.close();
    await i18n.changeLanguage('en');
  });

  it('shows the translated fallback when a route fails to render', async () => {
    render(<AppProviders router={routerWithBrokenRoute()} />);

    expect(
      await screen.findByRole('heading', { name: 'Něco se pokazilo' }),
    ).toBeDefined();
    expect(
      screen.getByRole('button', { name: 'Obnovit stránku' }),
    ).toBeDefined();
  });

  it('reports a route render error to Sentry once', async () => {
    const events: Sentry.ErrorEvent[] = [];
    Sentry.init({
      dsn: 'https://public@sentry.invalid/1',
      // No default integrations, so Dedupe can't hide a second report.
      defaultIntegrations: false,
      beforeSend: (event) => {
        events.push(event);
        return null;
      },
    });

    render(<AppProviders router={routerWithBrokenRoute()} />);
    await screen.findByRole('heading', { name: 'Něco se pokazilo' });

    expect(events).toHaveLength(1);
    expect(events[0].exception?.values?.[0].value).toBe('route render failed');
  });
});
