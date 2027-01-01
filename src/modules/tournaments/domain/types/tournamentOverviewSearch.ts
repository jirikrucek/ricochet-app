import * as z from 'zod/mini';

import { sortDirections } from '@/shared/domain/types/listSearch';

// The columns the overview can be sorted by.
export const tournamentSorts = ['date', 'name'] as const;
export type TournamentSort = (typeof tournamentSorts)[number];

// The tournament overview's view lives in the URL (ADR 0032). Each field falls
// back to its default on its own, so one bad param never breaks the others,
// and the route strips defaults so the default view has a clean URL.
export const tournamentOverviewSearchDefaults = {
  sort: 'date',
  direction: 'desc',
} as const satisfies Record<string, unknown>;

export const tournamentOverviewSearchSchema = z.object({
  sort: z.catch(
    z._default(z.enum(tournamentSorts), tournamentOverviewSearchDefaults.sort),
    tournamentOverviewSearchDefaults.sort,
  ),
  direction: z.catch(
    z._default(
      z.enum(sortDirections),
      tournamentOverviewSearchDefaults.direction,
    ),
    tournamentOverviewSearchDefaults.direction,
  ),
});

export type TournamentOverviewView = z.output<
  typeof tournamentOverviewSearchSchema
>;
