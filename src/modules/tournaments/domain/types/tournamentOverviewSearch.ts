import * as z from 'zod/mini';

import { countryCodeSchema } from '@/shared/domain/types/countryCode';
import {
  all,
  firstPage,
  orAll,
  pageSchema,
  sortDirections,
} from '@/shared/domain/types/listSearch';

// The columns the overview can be sorted by.
export const tournamentSorts = ['date', 'name'] as const;
export type TournamentSort = (typeof tournamentSorts)[number];

// The tournament overview's view lives in the URL (ADR 0032). Each field falls
// back to its default on its own, so one bad param never breaks the others,
// and the route strips defaults so the default view has a clean URL.
export const tournamentOverviewSearchDefaults = {
  sort: 'date',
  direction: 'desc',
  country: all,
  page: firstPage,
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
  country: z.catch(
    z._default(
      orAll(countryCodeSchema),
      tournamentOverviewSearchDefaults.country,
    ),
    tournamentOverviewSearchDefaults.country,
  ),
  page: pageSchema,
});

export type TournamentOverviewView = z.output<
  typeof tournamentOverviewSearchSchema
>;

// The filter on its own: what the filters panel's form holds, validated the same
// way as the URL, so the form and the URL agree on what a filter is.
export const tournamentFiltersSchema = z.pick(tournamentOverviewSearchSchema, {
  country: true,
});

export type TournamentFilters = z.output<typeof tournamentFiltersSchema>;
