import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { TournamentOverviewView } from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { fetchTournamentsPage } from './api/fetchTournamentsPage';

// The tournaments change only when someone loads them by hand, so a view revisited
// within this window comes from the cache instead of the network.
const staleTime = 5 * 60 * 1000;

// The key starts with the RPC name, so the shared QueryCache.onError reports a
// failure with enough context to find it in Supabase's logs
// (docs/standards/observability-standard.md). The previous rows stay on screen
// while those of a new view load, so `isPlaceholderData` says whether the data is
// for this view yet.
export function useTournamentsPage(
  view: TournamentOverviewView,
  language: string,
) {
  return useQuery({
    queryKey: ['tournaments_sorted', language, view],
    queryFn: ({ signal }) => fetchTournamentsPage(view, language, { signal }),
    staleTime,
    placeholderData: keepPreviousData,
  });
}
