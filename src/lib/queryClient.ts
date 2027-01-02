import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { Sentry } from './sentry';

// The HTTP statuses a second try can fix: no answer at all (0), and a gateway
// or server that is briefly unavailable. A data-access function puts the
// status on the error it throws.
const transientStatuses = new Set([0, 502, 503, 504, 520]);

function statusOf(error: Error): number | undefined {
  return 'status' in error && typeof error.status === 'number'
    ? error.status
    : undefined;
}

function isTransient(error: Error): boolean {
  const status = statusOf(error);
  return status !== undefined && transientStatuses.has(status);
}

// Sentry doesn't read an error's own fields, so the ones of a Supabase error are
// passed on by name.
const supabaseErrorFields = ['code', 'details', 'hint'];

function supabaseDetailsOf(error: Error) {
  return Object.fromEntries(
    Object.entries(error).filter(
      ([field, value]) =>
        supabaseErrorFields.includes(field) && value !== undefined,
    ),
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
      // The table or RPC name (docs/standards/observability-standard.md).
      const source = String(query.queryKey[0]);
      const status = statusOf(error);
      Sentry.captureException(error, {
        tags: {
          query_source: source,
          ...(status !== undefined && { http_status: status }),
        },
        // Lists fail in the same shared code, so their stacks alone may not keep
        // the failures of two tables in separate Sentry issues.
        fingerprint: ['{{ default }}', source],
        extra: { queryKey: query.queryKey, ...supabaseDetailsOf(error) },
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
