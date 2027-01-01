import { useQuery } from '@tanstack/react-query';

import { fetchTournamentHostCountries } from './api/fetchTournamentHostCountries';

// See useTournamentsPage.
const staleTime = 5 * 60 * 1000;

export function useTournamentHostCountries() {
  return useQuery({
    queryKey: ['tournament_host_countries'],
    queryFn: ({ signal }) => fetchTournamentHostCountries({ signal }),
    staleTime,
  });
}
