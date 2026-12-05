import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { Sentry } from './sentry';

// postgrest-js is the one retry layer: it retries a GET 3 times, only on a
// network failure or a 503 / 520, and stops when the query's signal aborts.
// A second layer here would multiply its requests and its wait, and would
// also retry errors that can never succeed, such as a row failing validation.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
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
