import {
  tournamentDetailSchema,
  type TournamentDetail,
} from '@/modules/tournaments/domain/types/tournamentDetail';
import { toTournament } from './toTournament';
import type { TournamentDetailRow } from './tournamentDetailRow';

// What the overview shows, mapped by toTournament, and the venue.
export function toTournamentDetail(row: TournamentDetailRow): TournamentDetail {
  return tournamentDetailSchema.parse({
    ...toTournament(row),
    venueName: row.venue_name,
    venueMapUrl: row.venue_map_url,
  });
}
