import {
  nationalitySchema,
  type Nationality,
} from '@/modules/players/domain/types/player';
import { supabase } from '@/db/supabaseClient';
import type { FetchOptions } from '@/shared/data-access/api/fetchOptions';
import { withStatus } from '@/shared/data-access/api/withStatus';

// The nationalities some player has. Empty means no players exist, because every
// player has a nationality.
export async function fetchPlayerNationalities({
  client = supabase,
  signal,
}: FetchOptions = {}): Promise<Nationality[]> {
  let query = client.from('player_nationalities').select('nationality');
  if (signal) {
    query = query.abortSignal(signal);
  }
  const { data, error, status } = await query;

  if (error) {
    throw withStatus(error, status);
  }

  return data.map((row) => nationalitySchema.parse(row.nationality));
}
