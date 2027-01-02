import { useQuery } from '@tanstack/react-query';

import { fetchTournamentResults } from './api/fetchTournamentResults';

// See useTournamentsPage.
const staleTime = 5 * 60 * 1000;

export function useTournamentResults(tournamentId: number) {
  return useQuery({
    queryKey: ['tournament_results', tournamentId],
    queryFn: ({ signal }) => fetchTournamentResults(tournamentId, { signal }),
    staleTime,
  });
}
