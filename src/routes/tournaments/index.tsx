import { createFileRoute } from '@tanstack/react-router';

import { TournamentOverview } from '@/modules/tournaments/features/tournament-overview/TournamentOverview';

export const Route = createFileRoute('/tournaments/')({
  component: TournamentOverview,
});
