import { expect, it } from 'vitest';

import { supabase } from '@/db/supabaseClient';
import { formatSurname } from '@/shared/domain/utils/formatSurname';
import { fetchTournamentResults } from './fetchTournamentResults';

async function resultsOf(name: string, startDate: string) {
  const { data, error } = await supabase
    .from('tournaments')
    .select('id')
    .eq('name', name)
    .eq('start_date', startDate)
    .single();
  if (error) throw error;
  return (await fetchTournamentResults(data.id)).map(
    ({ place, player, points }) => [
      place,
      `${player.firstName} ${formatSurname(player)}`,
      player.nationality,
      points,
    ],
  );
}

it("returns one tournament's results from the winner down", async () => {
  expect(await resultsOf('Amber Open', '2026-09-12')).toEqual([
    [1, 'Pieter de Vries', 'NL', 100],
    [2, 'Jana Nováková', 'CZ', 80],
    [3, 'Tomáš Kovář jr.', 'CZ', 65],
    [4, 'Anna Szabó', 'HU', 50],
    [5, 'Lukas Wagner', 'DE', 40],
  ]);
  expect(await resultsOf('Amber Open', '2025-09-13')).toEqual([
    [1, 'Jana Nováková', 'CZ', 100],
    [2, 'Hugo Moreau', 'FR', 80],
  ]);
});

it('returns nothing for a tournament without results', async () => {
  expect(await resultsOf('Aspen Open', '2025-12-07')).toEqual([]);
});
