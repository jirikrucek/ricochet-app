import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import {
  tournamentOverviewSearchDefaults,
  tournamentOverviewSearchSchema,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { TournamentOverview } from '@/modules/tournaments/features/tournament-overview/TournamentOverview';

export const Route = createFileRoute('/tournaments/')({
  validateSearch: tournamentOverviewSearchSchema,
  // Default values never show in the URL, so the default view is `/tournaments`.
  search: {
    middlewares: [stripSearchParams(tournamentOverviewSearchDefaults)],
  },
  component: TournamentOverview,
});
