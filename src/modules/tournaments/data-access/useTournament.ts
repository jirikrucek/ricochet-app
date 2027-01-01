import { useQuery } from '@tanstack/react-query';

import { fetchTournament } from './api/fetchTournament';

// See useTournamentsPage.
const staleTime = 5 * 60 * 1000;

export function useTournament(id: number) {
  return useQuery({
    queryKey: ['tournaments', id],
    queryFn: ({ signal }) => fetchTournament(id, { signal }),
    staleTime,
  });
}
