import { afterEach, describe, expect, it, vi } from 'vitest';

// The module under test imports the Supabase client, which reads these at load.
vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_unit');
const { fetchTournamentResults } = await import('./fetchTournamentResults');

function stubResponse(body: string, status: number) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    Promise.resolve(new Response(body, { status })),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('fetchTournamentResults', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes the signal to the request, so leaving the page aborts it', async () => {
    const fetchMock = stubResponse('[]', 200);
    const controller = new AbortController();

    expect(
      await fetchTournamentResults(7, { signal: controller.signal }),
    ).toEqual([]);

    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controller.signal);
  });

  it('throws an error response with its status', async () => {
    stubResponse('{"message":"Service Unavailable"}', 503);

    await expect(fetchTournamentResults(7)).rejects.toMatchObject({
      status: 503,
    });
  });
});
