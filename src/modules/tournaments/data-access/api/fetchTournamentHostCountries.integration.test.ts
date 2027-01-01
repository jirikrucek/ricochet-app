import { expect, it } from 'vitest';

import { fetchTournamentHostCountries } from './fetchTournamentHostCountries';

it('returns each country that hosts a seeded tournament, once', async () => {
  const countries = await fetchTournamentHostCountries();

  expect([...countries].sort()).toEqual(['CZ', 'DE', 'GB', 'HU', 'NL', 'PL']);
});
