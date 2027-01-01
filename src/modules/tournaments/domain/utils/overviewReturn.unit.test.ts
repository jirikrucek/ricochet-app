import { describe, expect, it } from 'vitest';

import {
  tournamentOverviewSearchDefaults,
  type TournamentOverviewView,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { overviewReturnState, readOverviewReturn } from './overviewReturn';

const view: TournamentOverviewView = {
  sort: 'name',
  direction: 'desc',
  country: 'CZ',
  page: 2,
};

describe('readOverviewReturn', () => {
  it('reads the view the visitor left', () => {
    expect(readOverviewReturn(overviewReturnState(view))).toEqual(view);
  });

  it('is the default view when the visitor came from elsewhere', () => {
    expect(readOverviewReturn({})).toEqual(tournamentOverviewSearchDefaults);
  });

  it('replaces only what no longer fits', () => {
    const state = overviewReturnState({
      ...view,
      country: 'XX' as TournamentOverviewView['country'],
    });

    expect(readOverviewReturn(state)).toEqual({ ...view, country: 'all' });
  });

  it('is the default view when what was kept is no view at all', () => {
    const state = overviewReturnState(
      'name' as unknown as TournamentOverviewView,
    );

    expect(readOverviewReturn(state)).toEqual(tournamentOverviewSearchDefaults);
  });
});
