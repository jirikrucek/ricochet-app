import type { Database } from '@/db/supabase.types';

// The columns fetchTournamentsPage selects. PostgREST narrows a function call to the
// selected columns, so both positions must be here for the query to order by one.
export const tournamentColumns =
  'id, name, host_country, start_date, end_date, name_position, date_position';

// The generated types mark every field of a composite type nullable, which isn't
// what tournaments_sorted returns. toTournament validates the row, so a real null
// would fail there instead of reaching the app.
export type TournamentRow = Omit<
  Database['public']['CompositeTypes']['tournament_sorted'],
  'name_position' | 'date_position'
>;
