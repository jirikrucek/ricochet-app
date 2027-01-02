import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { $ZodError } from 'zod/v4/core';

import type { Database } from '@/db/supabase.types';
import {
  playerOverviewSearchDefaults,
  type PlayerOverviewView,
} from '@/modules/players/domain/types/playerOverviewSearch';
import { buildPlayerRow } from './playerRowMocks';

// The module under test imports the Supabase client, which reads these at load.
vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_unit');
const { fetchPlayersPage } = await import('./fetchPlayersPage');

type Answer = {
  data: unknown[] | null;
  count: number | null;
  error: { code: string } | null;
  status?: number;
};

// Stands in for the Supabase client, the external I/O. Records what the query
// asked for and gives the next answer when the range ends the chain.
function clientAnswering(...answers: Answer[]) {
  const calls = {
    rpc: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    range: vi.fn(),
  };
  const builder = {
    select: () => builder,
    eq: (...args: unknown[]) => {
      calls.eq(...args);
      return builder;
    },
    order: (...args: unknown[]) => {
      calls.order(...args);
      return builder;
    },
    range: (...args: unknown[]) => {
      calls.range(...args);
      return Promise.resolve(answers.shift());
    },
  };
  const client = {
    rpc: (...args: unknown[]) => {
      calls.rpc(...args);
      return builder;
    },
  } as unknown as SupabaseClient<Database>;
  return { client, calls };
}

const view = (overrides: Partial<PlayerOverviewView> = {}) => ({
  ...playerOverviewSearchDefaults,
  ...overrides,
});
const rows = (count: number) =>
  Array.from({ length: count }, () => buildPlayerRow());

describe('fetchPlayersPage', () => {
  let answer: Answer;

  beforeEach(() => {
    answer = { data: rows(25), count: 60, error: null };
  });

  it('asks for the sorted page of the language, without filters for "all"', async () => {
    const { client, calls } = clientAnswering(answer);

    await fetchPlayersPage(view({ page: 2 }), 'cs', { client });

    expect(calls.rpc.mock.calls[0]?.[1]).toEqual({ ui_language: 'cs' });
    expect(calls.eq).not.toHaveBeenCalled();
    expect(calls.range).toHaveBeenCalledWith(25, 49);
  });

  // The most points give rank 1, so both columns share two orders. A player without a
  // rank comes last in both, and equal ranks go by surname, A to Z.
  it.each([
    [{}, true],
    [{ sort: 'rank', direction: 'desc' }, false],
    [{ sort: 'points', direction: 'desc' }, true],
    [{ sort: 'points', direction: 'asc' }, false],
  ] as const)('orders %o by rank, then surname', async (sorting, ascending) => {
    const { client, calls } = clientAnswering(answer);

    await fetchPlayersPage(view(sorting), 'en', { client });

    expect(calls.order.mock.calls).toEqual([
      ['rank', { ascending, nullsFirst: false }],
      ['sort_position', { ascending: true }],
    ]);
  });

  it.each([
    ['asc', true],
    ['desc', false],
  ] as const)('orders by surname %s', async (direction, ascending) => {
    const { client, calls } = clientAnswering(answer);

    await fetchPlayersPage(view({ sort: 'surname', direction }), 'en', {
      client,
    });

    expect(calls.order.mock.calls).toEqual([['sort_position', { ascending }]]);
  });

  it('turns the view into filters', async () => {
    const { client, calls } = clientAnswering(answer);

    await fetchPlayersPage(view({ nationality: 'CZ', sex: 'female' }), 'en', {
      client,
    });

    expect(calls.eq).toHaveBeenCalledWith('nationality', 'CZ');
    expect(calls.eq).toHaveBeenCalledWith('sex', 'female');
  });

  it('derives the page count from the total', async () => {
    const { client } = clientAnswering(answer);

    expect(await fetchPlayersPage(view(), 'en', { client })).toMatchObject({
      total: 60,
      page: 1,
      pageCount: 3,
    });
  });

  it('counts an empty list as one page', async () => {
    const { client } = clientAnswering({ data: [], count: 0, error: null });

    expect(await fetchPlayersPage(view(), 'en', { client })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it('falls back to page 1 when the range is beyond the total', async () => {
    const { client, calls } = clientAnswering(
      { data: null, count: null, error: { code: 'PGRST103' } },
      answer,
    );

    const result = await fetchPlayersPage(view({ page: 9 }), 'en', { client });

    expect(result).toMatchObject({ page: 1, total: 60 });
    expect(calls.range).toHaveBeenLastCalledWith(0, 24);
  });

  it('fetches page 1 directly when the requested range cannot be represented exactly', async () => {
    const { client, calls } = clientAnswering(answer);

    const result = await fetchPlayersPage(
      view({ page: Number.MAX_SAFE_INTEGER, nationality: 'CZ' }),
      'en',
      { client },
    );

    expect(calls.range.mock.calls).toEqual([[0, 24]]);
    expect(calls.eq).toHaveBeenCalledWith('nationality', 'CZ');
    expect(result).toMatchObject({ page: 1, total: 60 });
  });

  it('falls back to page 1 when the range starts exactly at the total', async () => {
    const { client } = clientAnswering(
      { data: [], count: 50, error: null },
      answer,
    );

    const result = await fetchPlayersPage(view({ page: 3 }), 'en', { client });

    expect(result).toMatchObject({ page: 1, total: 60 });
  });

  it('throws any other Supabase error as an Error with its details and status', async () => {
    const error = {
      message: 'relation "players" does not exist',
      code: '42P01',
      details: 'Some details',
      hint: 'Some hint',
    };
    const { client } = clientAnswering({
      data: null,
      count: null,
      error,
      status: 404,
    });

    const thrown: unknown = await fetchPlayersPage(view({ page: 2 }), 'en', {
      client,
    }).catch((reason: unknown) => reason);

    expect(thrown).toBeInstanceOf(Error);
    expect(thrown).toMatchObject({ ...error, status: 404 });
  });

  it('throws when the answer has no total', async () => {
    const { client } = clientAnswering({
      data: rows(1),
      count: null,
      error: null,
    });

    await expect(fetchPlayersPage(view(), 'en', { client })).rejects.toThrow(
      /players_page_missing_count/,
    );
  });
});

// The app's own client, so these pin what the query client's retry policy
// relies on (src/lib/queryClient.ts): one request per call, and the status on
// the error.
describe('fetchPlayersPage failures', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('throws a network failure as status 0, without retrying it', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const result = expect(fetchPlayersPage(view(), 'en')).rejects.toMatchObject(
      { message: 'TypeError: Failed to fetch', status: 0 },
    );
    await vi.runAllTimersAsync();
    await result;

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws an error response with its status, without retrying it', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"message":"Service Unavailable"}', { status: 503 }),
    );

    const result = expect(fetchPlayersPage(view(), 'en')).rejects.toMatchObject(
      { status: 503 },
    );
    await vi.runAllTimersAsync();
    await result;

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws a row that fails validation as a ZodError', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify([buildPlayerRow({ sex: 'unknown' as 'male' })]),
        {
          status: 200,
          headers: { 'Content-Range': '0-0/1' },
        },
      ),
    );

    const result = expect(
      fetchPlayersPage(view(), 'en'),
    ).rejects.toBeInstanceOf($ZodError);
    await vi.runAllTimersAsync();
    await result;

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('passes the signal to the request, so leaving the view aborts it', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(rows(1)), {
        status: 200,
        headers: { 'Content-Range': '0-0/1' },
      }),
    );
    const controller = new AbortController();

    await fetchPlayersPage(view(), 'en', { signal: controller.signal });

    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controller.signal);
  });
});
