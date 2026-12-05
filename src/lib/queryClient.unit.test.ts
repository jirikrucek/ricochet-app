// @vitest-environment jsdom
// query-core retries only where a `window` exists, as in the browser.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryObserver } from '@tanstack/react-query';

import { queryClient } from './queryClient';
import { Sentry } from './sentry';

// Unit tests have no Sentry DSN, so the real `captureException` is a no-op:
// a spy is the only way to see the report.
vi.mock('./sentry', () => ({ Sentry: { captureException: vi.fn() } }));

describe('queryClient', () => {
  it('reports a failed query to Sentry with its query key', async () => {
    const error = new Error('fetch failed');
    const queryKey = ['players_sorted', { page: 1 }];

    await expect(
      queryClient.fetchQuery({
        queryKey,
        queryFn: () => Promise.reject(error),
        retry: false,
      }),
    ).rejects.toBe(error);

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      extra: { queryKey },
    });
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
        expect(await attemptsUntilError({ status })).toBe(4);
      },
    );

    it("doesn't retry a 500", async () => {
      expect(await attemptsUntilError({ status: 500 })).toBe(1);
    });

    it("doesn't retry a row that fails validation", async () => {
      expect(await attemptsUntilError(new Error('invalid row'))).toBe(1);
    });
  });
});
