import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/lib/i18n';
import { Sentry } from '@/lib/sentry';
import { appRouterOptions } from '@/lib/routerOptions';
import { AppProviders } from './AppProviders';

function Broken(): never {
  throw new Error('route render failed');
}

function routerWithBrokenRoute() {
  return createRouter({
    routeTree: createRootRoute({ component: Broken }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
    ...appRouterOptions,
  });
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
