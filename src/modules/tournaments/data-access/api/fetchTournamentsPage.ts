import type { TournamentOverviewPage } from '@/modules/tournaments/domain/types/tournamentOverviewPage';
import type { TournamentOverviewView } from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { supabase } from '@/db/supabaseClient';
import { fetchListPage } from '@/shared/data-access/api/fetchListPage';
import type { FetchOptions } from '@/shared/data-access/api/fetchOptions';
import { all, firstPage } from '@/shared/domain/types/listSearch';
import { toTournament } from './toTournament';
import { tournamentColumns } from './tournamentRow';

// The first page of the view, in the order of the UI language (ADR 0020).
export function fetchTournamentsPage(
  view: TournamentOverviewView,
  language: string,
  { client = supabase, signal }: FetchOptions = {},
): Promise<TournamentOverviewPage> {
  return fetchListPage({
    page: firstPage,
    toItem: toTournament,
    missingCountMessage:
      'tournaments_page_missing_count: the response had no total',
    fetchRange: (from, to) => {
      let query = client
        .rpc(
          'tournaments_sorted',
          { ui_language: language },
          { count: 'exact', get: true },
        )
        .select(tournamentColumns);
      if (view.country !== all) {
        query = query.eq('host_country', view.country);
      }
      if (signal) {
        query = query.abortSignal(signal);
      }
      return query
        .order(`${view.sort}_position`, { ascending: view.direction === 'asc' })
        .range(from, to);
    },
  });
}
