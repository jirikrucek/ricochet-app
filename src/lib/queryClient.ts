import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { Sentry } from './sentry';

// The HTTP statuses a second try can fix: no answer at all (0), and a gateway
// or server that is briefly unavailable. A data-access function puts the
// status on the error it throws.
const transientStatuses = new Set([0, 502, 503, 504, 520]);

function isTransient(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number' &&
    transientStatuses.has(error.status)
  );
}

// The one retry layer, so postgrest-js's own retry is off
// (src/db/supabaseClient.ts): a second layer would multiply the requests and
// the wait. It retries 3 times, 1 s, 2 s and 4 s apart, and never retries an
// error that can't succeed, such as a 500 or a row failing validation.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => failureCount < 3 && isTransient(error),
    },
  },
  queryCache: new QueryCache({
    onError: (error, query) => {
      Sentry.captureException(error, {
        extra: { queryKey: query.queryKey },
      });
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      Sentry.captureException(error, {
        extra: { mutationKey: mutation.options.mutationKey },
      });
    },
  }),
});
