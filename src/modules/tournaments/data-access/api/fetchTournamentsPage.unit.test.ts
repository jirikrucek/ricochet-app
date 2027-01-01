import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { tournamentOverviewSearchDefaults as view } from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { buildTournamentRow } from './tournamentRowMocks';

// The module under test imports the Supabase client, which reads these at load.
vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_unit');
const { fetchTournamentsPage } = await import('./fetchTournamentsPage');

// The app's own client, so these pin what the query client's retry policy
// relies on (src/lib/queryClient.ts): one request per call, and the status on
// the error.
describe('fetchTournamentsPage requests', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('throws an error response with its status, without retrying it', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"message":"Service Unavailable"}', { status: 503 }),
    );

    await expect(fetchTournamentsPage(view, 'en')).rejects.toMatchObject({
      status: 503,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('passes the signal to the request, so leaving the view aborts it', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify([buildTournamentRow()]), {
        status: 200,
        headers: { 'Content-Range': '0-0/1' },
      }),
    );
    const controller = new AbortController();

    await fetchTournamentsPage(view, 'en', { signal: controller.signal });

    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controller.signal);
  });
});
