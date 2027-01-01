import * as z from 'zod/mini';

import { tournamentSchema } from './tournament';

// A tournament as its detail page uses it: what the overview shows, and where it
// takes place. The map link is rendered as a link, so only https passes.
export const tournamentDetailSchema = z.extend(tournamentSchema, {
  venueName: z.string().check(z.minLength(1)),
  venueMapUrl: z.url({ protocol: /^https$/ }),
});
export type TournamentDetail = z.infer<typeof tournamentDetailSchema>;
