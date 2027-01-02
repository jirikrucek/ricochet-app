import * as z from 'zod/mini';

import {
  all,
  firstPage,
  orAll,
  pageSchema,
  sortDirections,
} from '@/shared/domain/types/listSearch';
import { nationalitySchema, sexSchema } from './player';

// The columns the overview can be sorted by.
export const playerSorts = ['rank', 'surname', 'points'] as const;
export type PlayerSort = (typeof playerSorts)[number];

// The player overview's view lives in the URL (ADR 0032). Each field falls
// back to its default on its own, so one bad param never breaks the others,
// and the route strips defaults so the default view has a clean URL.
export const playerOverviewSearchDefaults = {
  sort: 'rank',
  direction: 'asc',
  nationality: all,
  sex: all,
  page: firstPage,
} as const satisfies Record<string, unknown>;

export const playerOverviewSearchSchema = z.object({
  sort: z.catch(
    z._default(z.enum(playerSorts), playerOverviewSearchDefaults.sort),
    playerOverviewSearchDefaults.sort,
  ),
  direction: z.catch(
    z._default(z.enum(sortDirections), playerOverviewSearchDefaults.direction),
    playerOverviewSearchDefaults.direction,
  ),
  nationality: z.catch(
    z._default(
      orAll(nationalitySchema),
      playerOverviewSearchDefaults.nationality,
    ),
    playerOverviewSearchDefaults.nationality,
  ),
  sex: z.catch(
    z._default(orAll(sexSchema), playerOverviewSearchDefaults.sex),
    playerOverviewSearchDefaults.sex,
  ),
  page: pageSchema,
});

export type PlayerOverviewView = z.output<typeof playerOverviewSearchSchema>;

// The two filters on their own: what the filters panel's form holds, validated
// the same way as the URL, so the form and the URL agree on what a filter is.
export const playerFiltersSchema = z.pick(playerOverviewSearchSchema, {
  nationality: true,
  sex: true,
});

export type PlayerFilters = z.output<typeof playerFiltersSchema>;
