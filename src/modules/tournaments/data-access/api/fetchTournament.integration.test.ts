import { expect, it } from 'vitest';

import { tournamentOverviewSearchDefaults } from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { fetchTournament } from './fetchTournament';
import { fetchTournamentsPage } from './fetchTournamentsPage';

it('returns a listed tournament with its exact dates and venue', async () => {
  const { rows } = await fetchTournamentsPage(
    tournamentOverviewSearchDefaults,
    'en',
  );
  const listed = rows.find(({ name }) => name === 'Amber Open');

  expect(await fetchTournament(Number(listed?.id))).toEqual({
    id: listed?.id,
    name: 'Amber Open',
    hostCountry: 'PL',
    startDate: '2026-09-12',
    endDate: '2026-09-13',
    venueName: 'Amber Sports Hall',
    venueMapUrl: 'https://maps.example.com/amber-sports-hall',
  });
});

// The second is the largest number the app asks for.
it.each([999_999, Number.MAX_SAFE_INTEGER])(
  'answers null for %d, which no tournament has',
  async (id) => {
    expect(await fetchTournament(id)).toBeNull();
  },
);
