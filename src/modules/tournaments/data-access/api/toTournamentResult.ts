import {
  tournamentResultSchema,
  type TournamentResult,
} from '@/modules/tournaments/domain/types/tournamentResult';
import type { TournamentResultRow } from './tournamentResultRow';

// Renames the columns to the domain's fields, then validates against the domain
// schema. Throws on a row that doesn't fit.
export function toTournamentResult({
  place,
  points,
  player,
}: TournamentResultRow): TournamentResult {
  return tournamentResultSchema.parse({
    place,
    points,
    player: {
      id: player.id,
      firstName: player.first_name,
      ...(player.surname_prefix !== null && {
        surnamePrefix: player.surname_prefix,
      }),
      surname: player.surname,
      ...(player.surname_suffix !== null && {
        surnameSuffix: player.surname_suffix,
      }),
      nationality: player.nationality,
    },
  });
}
