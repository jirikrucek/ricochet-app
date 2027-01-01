import { describe, expect, it } from 'vitest';

import type { TournamentRow } from './tournamentRow';
import { buildTournamentRow } from './tournamentRowMocks';
import { toTournament } from './toTournament';

describe('toTournament', () => {
  it('maps every field of a row', () => {
    const row = buildTournamentRow({
      id: 7,
      name: 'Amber Open',
      host_country: 'PL',
      start_date: '2026-09-12',
      end_date: '2026-09-13',
    });

    expect(toTournament(row)).toEqual({
      id: 7,
      name: 'Amber Open',
      hostCountry: 'PL',
      startDate: '2026-09-12',
      endDate: '2026-09-13',
    });
  });

  it.each<[string, Partial<TournamentRow>]>([
    [
      'a host country the app does not know',
      { host_country: 'ZZ' as TournamentRow['host_country'] },
    ],
    ['an empty name', { name: '' }],
    ['a date that is not an ISO date', { start_date: '12.9.2026' }],
    ['a missing end date', { end_date: null }],
  ])('rejects %s', (_, overrides) => {
    expect(() => toTournament(buildTournamentRow(overrides))).toThrow();
  });
});
