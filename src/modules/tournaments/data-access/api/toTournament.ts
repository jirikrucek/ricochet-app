import {
  tournamentSchema,
  type Tournament,
} from '@/modules/tournaments/domain/types/tournament';
import type { TournamentRow } from './tournamentRow';

// Renames the columns to the domain's fields, then validates against the domain
// schema. Throws on a row that doesn't fit, so schema drift surfaces as the query's
// error state instead of a silently partial list.
export function toTournament(row: TournamentRow): Tournament {
  return tournamentSchema.parse({
    id: row.id,
    name: row.name,
    hostCountry: row.host_country,
    startDate: row.start_date,
    endDate: row.end_date,
  });
}
