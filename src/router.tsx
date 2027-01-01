import { createRouter } from '@tanstack/react-router';
import type { TournamentOverviewView } from './modules/tournaments/domain/types/tournamentOverviewSearch';
import { appRouterOptions } from './lib/routerOptions';
import { routeTree } from './routeTree.gen';

export const router = createRouter({ routeTree, ...appRouterOptions });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
  // What a link can leave in the history entry it opens.
  interface HistoryState {
    // See src/modules/tournaments/domain/utils/overviewReturn.ts.
    tournamentOverviewView?: TournamentOverviewView;
  }
}
