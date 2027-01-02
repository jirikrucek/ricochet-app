import { createFileRoute } from '@tanstack/react-router';

import { TournamentDetail } from '@/modules/tournaments/features/tournament-detail/TournamentDetail';

export const Route = createFileRoute('/tournaments/$tournamentId')({
  component: TournamentDetail,
});
