import type { Database } from '@/db/supabase.types';

type Tables = Database['public']['Tables'];

// The columns fetchTournamentResults selects, with each player read through the
// result's foreign key.
export const tournamentResultColumns =
  'place, points, player:players(id, first_name, surname_prefix, surname, surname_suffix, nationality)';

export type TournamentResultRow = Pick<
  Tables['tournament_results']['Row'],
  'place' | 'points'
> & {
  player: Pick<
    Tables['players']['Row'],
    | 'id'
    | 'first_name'
    | 'surname_prefix'
    | 'surname'
    | 'surname_suffix'
    | 'nationality'
  >;
};
