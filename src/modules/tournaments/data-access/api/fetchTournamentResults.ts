import type { TournamentResult } from '@/modules/tournaments/domain/types/tournamentResult';
import { supabase } from '@/db/supabaseClient';
import type { FetchOptions } from '@/shared/data-access/api/fetchOptions';
import { withStatus } from '@/shared/data-access/api/withStatus';
import { toTournamentResult } from './toTournamentResult';
import { tournamentResultColumns } from './tournamentResultRow';

// Every result of one tournament, from the winner down. It isn't paged: once a
// tournament has been played, its results don't grow (ADR 0020). Empty when none are
// stored, and also when no tournament has the id.
export async function fetchTournamentResults(
  tournamentId: number,
  { client = supabase, signal }: FetchOptions = {},
): Promise<TournamentResult[]> {
  let query = client
    .from('tournament_results')
    .select(tournamentResultColumns)
    .eq('tournament_id', tournamentId)
    .order('place');
  if (signal) {
    query = query.abortSignal(signal);
  }
  const { data, error, status } = await query;

  if (error) {
    throw withStatus(error, status);
  }

  return data.map(toTournamentResult);
}
