import { supabase } from '@/db/supabaseClient';
import type { FetchOptions } from '@/shared/data-access/api/fetchOptions';
import { withStatus } from '@/shared/data-access/api/withStatus';
import {
  countryCodeSchema,
  type CountryCode,
} from '@/shared/domain/types/countryCode';

// The countries that host some tournament. Empty means no tournaments exist,
// because every tournament has a host country.
export async function fetchTournamentHostCountries({
  client = supabase,
  signal,
}: FetchOptions = {}): Promise<CountryCode[]> {
  let query = client.from('tournament_host_countries').select('host_country');
  if (signal) {
    query = query.abortSignal(signal);
  }
  const { data, error, status } = await query;

  if (error) {
    throw withStatus(error, status);
  }

  return data.map((row) => countryCodeSchema.parse(row.host_country));
}
