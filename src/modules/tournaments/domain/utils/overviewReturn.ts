import {
  tournamentOverviewSearchDefaults,
  tournamentOverviewSearchSchema,
  type TournamentOverviewView,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';

// The overview's view that a tournament's page leads back to. It travels in the
// state of the history entry, not in the URL, so a shared link stays the same for
// everyone and a reload keeps the way back.

export function overviewReturnState(view: TournamentOverviewView) {
  return { tournamentOverviewView: view };
}

// The default view when the visitor didn't come from the overview. The browser can
// keep an entry longer than a release of the app, so what it holds is checked.
export function readOverviewReturn(state: {
  tournamentOverviewView?: unknown;
}): TournamentOverviewView {
  const view = tournamentOverviewSearchSchema.safeParse(
    state.tournamentOverviewView,
  );
  return view.success ? view.data : tournamentOverviewSearchDefaults;
}
