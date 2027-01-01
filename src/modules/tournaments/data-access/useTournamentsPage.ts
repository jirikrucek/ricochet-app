import { useQuery } from '@tanstack/react-query';

import { fetchTournamentsPage } from './api/fetchTournamentsPage';

// The tournaments change only when someone loads them by hand, so a view revisited
// within this window comes from the cache instead of the network.
const staleTime = 5 * 60 * 1000;

// The key starts with the RPC name, so the shared QueryCache.onError reports a
// failure with enough context to find it in Supabase's logs
// (docs/standards/observability-standard.md).
export function useTournamentsPage(language: string) {
  return useQuery({
    queryKey: ['tournaments_sorted', language],
    queryFn: ({ signal }) => fetchTournamentsPage(language, { signal }),
    staleTime,
  });
}
