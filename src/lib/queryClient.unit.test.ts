import { describe, expect, it, vi } from 'vitest';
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
});
