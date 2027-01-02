import type { Database } from '@/db/supabase.types';

// The columns fetchTournament selects.
export const tournamentDetailColumns =
  'id, name, host_country, start_date, end_date, venue_name, venue_map_url';

export type TournamentDetailRow = Omit<
  Database['public']['Tables']['tournaments']['Row'],
  'created_at' | 'series_id'
>;
