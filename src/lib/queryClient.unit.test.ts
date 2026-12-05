// @vitest-environment jsdom
// query-core retries only where a `window` exists, as in the browser.
import { describe, expect, it, vi } from 'vitest';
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

  // postgrest-js already retries the requests that can succeed on a second try
  // (src/lib/queryClient.ts), so a query fails on its first error.
  it('runs a failing query only once', async () => {
    const queryFn = vi.fn(() => Promise.reject(new Error('invalid row')));
    const observer = new QueryObserver(queryClient, {
      queryKey: ['retry_policy'],
      queryFn,
    });

    await new Promise<void>((resolve) => {
      const unsubscribe = observer.subscribe((result) => {
        if (result.isError) {
          unsubscribe();
          resolve();
        }
      });
    });

    expect(queryFn).toHaveBeenCalledTimes(1);
  });
});
