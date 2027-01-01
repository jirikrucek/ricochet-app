import { afterEach, describe, expect, it, vi } from 'vitest';

// The module under test imports the Supabase client, which reads these at load.
vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_unit');
const { fetchTournamentHostCountries } =
  await import('./fetchTournamentHostCountries');

describe('fetchTournamentHostCountries', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes the signal to the request, so leaving the view aborts it', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response('[{"host_country":"CZ"}]', { status: 200 })),
    );
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();

    expect(
      await fetchTournamentHostCountries({ signal: controller.signal }),
    ).toEqual(['CZ']);

    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controller.signal);
  });

  it('throws an error response with its status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() =>
        Promise.resolve(
          new Response('{"message":"Bad Gateway"}', { status: 502 }),
        ),
      ),
    );

    await expect(fetchTournamentHostCountries()).rejects.toMatchObject({
      status: 502,
    });
  });
});
