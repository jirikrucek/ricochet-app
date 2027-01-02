import type { PlayerOverviewPage } from '@/modules/players/domain/types/playerOverviewPage';
import type { PlayerOverviewView } from '@/modules/players/domain/types/playerOverviewSearch';
import { supabase } from '@/db/supabaseClient';
import { fetchListPage } from '@/shared/data-access/api/fetchListPage';
import type { FetchOptions } from '@/shared/data-access/api/fetchOptions';
import { all } from '@/shared/domain/types/listSearch';
import { playerColumns } from './playerRow';
import { toPlayer } from './toPlayer';

// One page of the view, in its sort order, with surnames in the order of the UI language
// (ADR 0020).
export function fetchPlayersPage(
  view: PlayerOverviewView,
  language: string,
  { client = supabase, signal }: FetchOptions = {},
): Promise<PlayerOverviewPage> {
  return fetchListPage({
    page: view.page,
    toItem: toPlayer,
    missingCountMessage:
      'players_page_missing_count: the response had no total',
    fetchRange: (from, to) => {
      let query = client
        .rpc(
          'players_sorted',
          { ui_language: language },
          { count: 'exact', get: true },
        )
        .select(playerColumns);
      if (view.nationality !== all) {
        query = query.eq('nationality', view.nationality);
      }
      if (view.sex !== all) {
        query = query.eq('sex', view.sex);
      }
      if (signal) {
        query = query.abortSignal(signal);
      }
      const isAscending = view.direction === 'asc';
      if (view.sort === 'surname') {
        return query
          .order('sort_position', { ascending: isAscending })
          .range(from, to);
      }
      // The most points give rank 1, so points order the players as rank does, the other
      // way round. Ordering by rank keeps the players without one last in both.
      return query
        .order('rank', {
          ascending: view.sort === 'rank' ? isAscending : !isAscending,
          nullsFirst: false,
        })
        .order('sort_position', { ascending: true })
        .range(from, to);
    },
  });
}
