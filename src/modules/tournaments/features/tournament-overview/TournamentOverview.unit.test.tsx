import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  stripSearchParams,
} from '@tanstack/react-router';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/lib/i18n';
import type { Tournament } from '@/modules/tournaments/domain/types/tournament';
import { buildTournament } from '@/modules/tournaments/domain/types/tournamentMocks';
import type { TournamentOverviewPage } from '@/modules/tournaments/domain/types/tournamentOverviewPage';
import {
  tournamentOverviewSearchDefaults,
  tournamentOverviewSearchSchema,
  type TournamentOverviewView,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import type { CountryCode } from '@/shared/domain/types/countryCode';
import { mockMatchMedia } from '@/shared/ui/matchMediaMocks';
import { TournamentOverview } from './TournamentOverview';

// Mock data only (docs/standards/testing-standard.md): the two data-access/api
// calls are the only external I/O, so they are the only things mocked.
const fetchTournamentsPage =
  vi.fn<
    (
      view: TournamentOverviewView,
      language: string,
    ) => Promise<TournamentOverviewPage>
  >();
const fetchTournamentHostCountries = vi.fn<() => Promise<CountryCode[]>>();
vi.mock('@/modules/tournaments/data-access/api/fetchTournamentsPage', () => ({
  fetchTournamentsPage: (view: TournamentOverviewView, language: string) =>
    fetchTournamentsPage(view, language),
}));
vi.mock(
  '@/modules/tournaments/data-access/api/fetchTournamentHostCountries',
  () => ({
    fetchTournamentHostCountries: () => fetchTournamentHostCountries(),
  }),
);

function pageOf(
  rows: Tournament[],
  overrides: Partial<TournamentOverviewPage> = {},
): TournamentOverviewPage {
  return { rows, total: rows.length, page: 1, pageCount: 1, ...overrides };
}

function deferred<TValue>() {
  let resolve: (value: TValue) => void = () => {};
  const promise = new Promise<TValue>((r) => (resolve = r));
  return { promise, resolve };
}

function renderTournamentOverview(path = '/tournaments') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const rootRoute = createRootRoute({ component: Outlet });
  const tournamentsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/tournaments/',
    // Same search handling as src/routes/tournaments/index.tsx.
    validateSearch: tournamentOverviewSearchSchema,
    search: {
      middlewares: [stripSearchParams(tournamentOverviewSearchDefaults)],
    },
    component: TournamentOverview,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([tournamentsRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router };
}

function applyCountry(name: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  fireEvent.click(screen.getByRole('combobox', { name: 'Country' }));
  const option = screen.getByRole('option', { name });
  fireEvent.mouseMove(option);
  fireEvent.click(option);
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
}

let viewport: ReturnType<typeof mockMatchMedia>;

beforeEach(async () => {
  // The filters panel follows the viewport; jsdom's matchMedia never reports a
  // viewport change.
  viewport = mockMatchMedia(true);
  fetchTournamentsPage.mockReset();
  fetchTournamentHostCountries.mockReset();
  fetchTournamentHostCountries.mockResolvedValue(['CZ', 'PL']);
  // jsdom doesn't implement it, and the router calls it on every navigation.
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
  viewport.restore();
});

it('shows the error when only the host countries fail, and retries only them', async () => {
  fetchTournamentsPage.mockResolvedValue(
    pageOf([buildTournament({ name: 'Amber Open' })]),
  );
  fetchTournamentHostCountries
    .mockRejectedValueOnce(new Error('network down'))
    .mockResolvedValueOnce(['CZ']);

  renderTournamentOverview();

  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain("Tournaments couldn't be loaded.");
  await act(async () => {
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
  });

  expect(await screen.findByRole('cell', { name: 'Amber Open' })).toBeTruthy();
  expect(fetchTournamentHostCountries).toHaveBeenCalledTimes(2);
  expect(fetchTournamentsPage).toHaveBeenCalledTimes(1);
});

describe('TournamentOverview announcing a filter change', () => {
  const everyCountry = pageOf([buildTournament({ name: 'Everywhere' })]);

  it.each([
    [
      'the summary',
      pageOf([buildTournament({ name: 'Filtered' })]),
      'Showing 1–1 of 1',
    ],
    [
      'that nothing matches',
      pageOf([]),
      'No tournaments match the selected filters',
    ],
  ])('says %s once the answer has arrived', async (_, answer, message) => {
    const held = deferred<TournamentOverviewPage>();
    fetchTournamentsPage.mockResolvedValueOnce(everyCountry);
    fetchTournamentsPage.mockReturnValueOnce(held.promise);
    renderTournamentOverview();
    await screen.findByText('Everywhere');

    applyCountry('Poland');

    await waitFor(() => expect(fetchTournamentsPage).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Everywhere')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('');

    await act(async () => held.resolve(answer));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(message),
    );
  });

  it('says nothing when Back abandons the request', async () => {
    const held = deferred<TournamentOverviewPage>();
    fetchTournamentsPage.mockResolvedValueOnce(everyCountry);
    fetchTournamentsPage.mockReturnValueOnce(held.promise);
    const { router } = renderTournamentOverview();
    await screen.findByText('Everywhere');
    applyCountry('Poland');
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ country: 'PL' }),
    );

    await act(async () => router.history.back());
    await waitFor(() => expect(router.state.location.search).toEqual({}));
    await act(async () => held.resolve(pageOf([])));

    // Let the clear-and-announce timers run after going back.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(screen.getByText('Everywhere')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('');
  });
});
