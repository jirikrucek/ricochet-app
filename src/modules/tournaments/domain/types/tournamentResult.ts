import * as z from 'zod/mini';

import { countryCodeSchema } from '@/shared/domain/types/countryCode';

// How one player finished in one tournament. data-access/api validates what it loads
// against this schema, so a row that doesn't fit is rejected instead of rendered.
export const tournamentResultSchema = z.object({
  place: z.int().check(z.gte(1)),
  points: z.int().check(z.gte(0)),
  player: z.object({
    id: z.int(),
    firstName: z.string().check(z.minLength(1)),
    surnamePrefix: z.optional(z.string().check(z.minLength(1))),
    surname: z.string().check(z.minLength(1)),
    surnameSuffix: z.optional(z.string().check(z.minLength(1))),
    nationality: countryCodeSchema,
  }),
});
export type TournamentResult = z.infer<typeof tournamentResultSchema>;
