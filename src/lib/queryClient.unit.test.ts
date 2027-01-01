// @vitest-environment jsdom
// query-core retries only where a `window` exists, as in the browser.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryObserver } from '@tanstack/react-query';

import { queryClient } from './queryClient';
import { Sentry } from './sentry';

// Unit tests have no Sentry DSN, so the real `captureException` is a no-op:
// a spy is the only way to see the report.
vi.mock('./sentry', () => ({ Sentry: { captureException: vi.fn() } }));

// The shape of the error that data-access's `withStatus` makes of a failed
// Supabase request. The import rules keep this folder from using it here.
function supabaseError(status: number) {
  return Object.assign(new Error('Something failed'), {
    code: 'PGRST000',
    details: 'Some details',
    hint: null,
    status,
  });
}

describe('queryClient', () => {
  describe('report of a failed query', () => {
    beforeEach(() => {
      vi.mocked(Sentry.captureException).mockClear();
    });

    // Runs a query that fails with `error` and returns what Sentry was given.
    async function reportOf(error: Error, queryKey: unknown[]) {
      await expect(
        queryClient.fetchQuery({
          queryKey,
          queryFn: () => Promise.reject(error),
          retry: false,
        }),
      ).rejects.toBe(error);

      expect(Sentry.captureException).toHaveBeenCalledTimes(1);
      const [reported, context] = vi.mocked(Sentry.captureException).mock
        .lastCall!;
      expect(reported).toBe(error);
      return context;
    }

    it('names the status, the table or RPC and the Supabase details', async () => {
      const queryKey = ['players_sorted', { page: 1 }];

      expect(await reportOf(supabaseError(503), queryKey)).toStrictEqual({
        tags: { query_source: 'players_sorted', http_status: 503 },
        fingerprint: ['{{ default }}', 'players_sorted'],
        extra: {
          queryKey,
          code: 'PGRST000',
          details: 'Some details',
          hint: null,
        },
      });
    });

    it('tags a request that got no answer with status 0', async () => {
      expect(
        await reportOf(supabaseError(0), ['players_sorted']),
      ).toMatchObject({ tags: { http_status: 0 } });
    });

    it('has no status for an error without one, such as an invalid row', async () => {
      expect(
        await reportOf(new Error('invalid row'), ['players_sorted']),
      ).toStrictEqual({
        tags: { query_source: 'players_sorted' },
        fingerprint: ['{{ default }}', 'players_sorted'],
        extra: { queryKey: ['players_sorted'] },
      });
    });

    it.each(['players_sorted', 'tournaments_sorted'])(
      'groups the same failure of %s apart from other tables',
      async (source) => {
        expect(await reportOf(supabaseError(503), [source])).toMatchObject({
          fingerprint: ['{{ default }}', source],
        });
      },
    );
  });

  describe('retry policy', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      queryClient.clear();
      vi.useRealTimers();
    });

    // Runs a query that always fails with `error` until it settles, and says
    // how many times it ran.
    async function attemptsUntilError(error: unknown) {
      const queryFn = vi.fn(() => Promise.reject(error));
      const observer = new QueryObserver(queryClient, {
        queryKey: ['retry_policy'],
        queryFn,
      });
      const settled = new Promise<void>((resolve) => {
        const unsubscribe = observer.subscribe((result) => {
          if (result.isError) {
            unsubscribe();
            resolve();
          }
        });
      });
      await vi.runAllTimersAsync();
      await settled;
      return queryFn.mock.calls.length;
    }

    it.each([0, 502, 503, 504, 520])(
      'retries a request that failed with status %i 3 times',
      async (status) => {
        expect(await attemptsUntilError(supabaseError(status))).toBe(4);
      },
    );

    it("doesn't retry a 500", async () => {
      expect(await attemptsUntilError(supabaseError(500))).toBe(1);
    });

    it("doesn't retry a row that fails validation", async () => {
      expect(await attemptsUntilError(new Error('invalid row'))).toBe(1);
    });
  });
});
