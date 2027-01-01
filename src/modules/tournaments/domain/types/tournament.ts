import * as z from 'zod/mini';

import { countryCodeSchema } from '@/shared/domain/types/countryCode';

// A tournament as the overview uses it. data-access/api validates what it loads
// against this schema, so a row that doesn't fit is rejected instead of rendered.
// The dates are the first and the last day, as ISO dates (YYYY-MM-DD).
export const tournamentSchema = z.object({
  id: z.int(),
  name: z.string().check(z.minLength(1)),
  hostCountry: countryCodeSchema,
  startDate: z.iso.date(),
  endDate: z.iso.date(),
});
export type Tournament = z.infer<typeof tournamentSchema>;
