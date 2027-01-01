import type { TournamentDetail } from '@/modules/tournaments/domain/types/tournamentDetail';
import { supabase } from '@/db/supabaseClient';
import type { FetchOptions } from '@/shared/data-access/api/fetchOptions';
import { withStatus } from '@/shared/data-access/api/withStatus';
import { toTournamentDetail } from './toTournamentDetail';
import { tournamentDetailColumns } from './tournamentDetailRow';

// One tournament, or null when none has the id. That is an answer, not a failure,
// so it is neither retried nor reported.
export async function fetchTournament(
  id: number,
  { client = supabase, signal }: FetchOptions = {},
): Promise<TournamentDetail | null> {
  let query = client
    .from('tournaments')
    .select(tournamentDetailColumns)
    .eq('id', id);
  if (signal) {
    query = query.abortSignal(signal);
  }
  const { data, error, status } = await query.maybeSingle();

  if (error) {
    throw withStatus(error, status);
  }

  return data && toTournamentDetail(data);
}
