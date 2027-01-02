import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import i18n from '@/lib/i18n';
import type { TournamentDetail as TournamentDetailData } from '@/modules/tournaments/domain/types/tournamentDetail';
import { buildTournament } from '@/modules/tournaments/domain/types/tournamentMocks';
import type { TournamentResult } from '@/modules/tournaments/domain/types/tournamentResult';
import { TournamentDetail } from './TournamentDetail';

// Mock data only (docs/standards/testing-standard.md): the data-access/api calls are
// the only external I/O, so they are the only things mocked.
const fetchTournament =
  vi.fn<(id: number) => Promise<TournamentDetailData | null>>();
vi.mock('@/modules/tournaments/data-access/api/fetchTournament', () => ({
  fetchTournament: (id: number) => fetchTournament(id),
}));
const fetchTournamentResults =
  vi.fn<(id: number) => Promise<TournamentResult[]>>();
vi.mock('@/modules/tournaments/data-access/api/fetchTournamentResults', () => ({
  fetchTournamentResults: (id: number) => fetchTournamentResults(id),
}));

function renderAt(path: string) {
  const rootRoute = createRootRoute({ component: Outlet });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: '/tournaments/$tournamentId',
        component: TournamentDetail,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  fetchTournament.mockReset();
  fetchTournamentResults.mockReset().mockResolvedValue([]);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  await i18n.changeLanguage('en');
});

afterEach(cleanup);

it('asks for the tournament whose number is in the URL', async () => {
  fetchTournament.mockResolvedValue({
    ...buildTournament({ id: 17, name: 'Amber Open' }),
    venueName: 'Amber Sports Hall',
    venueMapUrl: 'https://maps.example.com/amber-sports-hall',
  });

  renderAt('/tournaments/17');

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Amber Open' }),
  ).toBeTruthy();
  expect(fetchTournament).toHaveBeenCalledExactlyOnceWith(17);
  expect(fetchTournamentResults).toHaveBeenCalledExactlyOnceWith(17);
});

it('sends no request for an address that is no stored number', async () => {
  renderAt('/tournaments/abc');

  expect(await screen.findByText("This tournament doesn't exist")).toBeTruthy();
  expect(fetchTournament).not.toHaveBeenCalled();
  expect(fetchTournamentResults).not.toHaveBeenCalled();
});
