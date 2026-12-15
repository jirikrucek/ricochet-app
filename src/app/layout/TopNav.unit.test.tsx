import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '@/lib/i18n';
import { appRouterOptions } from '@/lib/routerOptions';
import { mockMatchMedia } from '@/shared/ui/matchMediaMocks';
import { TopNav } from './TopNav';

function renderTopNav() {
  const router = createRouter({
    routeTree: createRootRoute({ component: TopNav }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
    ...appRouterOptions,
  });
  render(<RouterProvider router={router} />);
}

describe('TopNav', () => {
  let viewport: ReturnType<typeof mockMatchMedia>;

  beforeEach(() => {
    // jsdom's matchMedia never reports a viewport change; the nav listens for the
    // tablet breakpoint.
    viewport = mockMatchMedia(false);
    // jsdom doesn't implement scrollTo; the router scrolls on navigation.
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  });

  afterEach(() => {
    cleanup();
    viewport.restore();
    vi.restoreAllMocks();
  });

  // Vector artwork stays sharp at any display density or zoom level.
  it('shows the logo as vector artwork', async () => {
    renderTopNav();

    const logoLink = await screen.findByRole('link', { name: 'Ricochet' });
    const image = logoLink.querySelector('img');

    expect(image?.getAttribute('src')).toMatch(
      /(\.svg(\?.*)?$)|(^data:image\/svg\+xml)/,
    );
  });
});
