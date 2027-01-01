import type { TournamentOverviewPage } from '@/modules/tournaments/domain/types/tournamentOverviewPage';
import { supabase } from '@/db/supabaseClient';
import { fetchListPage } from '@/shared/data-access/api/fetchListPage';
import type { FetchOptions } from '@/shared/data-access/api/fetchOptions';
import { firstPage } from '@/shared/domain/types/listSearch';
import { toTournament } from './toTournament';
import { tournamentColumns } from './tournamentRow';

// The newest tournaments, in the order of the UI language (ADR 0020).
export function fetchTournamentsPage(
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
      if (signal) {
        query = query.abortSignal(signal);
      }
      return query.order('date_position', { ascending: false }).range(from, to);
    },
  });
}
