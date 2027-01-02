import { describe, expect, it } from 'vitest';

import { supabase } from '@/db/supabaseClient';

// The ranking rules of players_sorted. Each test names the day the ranking is for, so
// none of them fails as the seeded results grow older.

const RANKING_DATE = '2027-01-02';

// The rank and the points of every player on a day, by first name, surname and suffix.
async function rankingOn(rankingDate: string) {
  const { data, error } = await supabase
    .rpc('players_sorted', { ui_language: 'en', ranking_date: rankingDate })
    .select('first_name, surname, surname_suffix, rank, points');
  if (error) throw error;
  return new Map(
    data.map(({ first_name, surname, surname_suffix, rank, points }) => [
      [first_name, surname, surname_suffix].filter(Boolean).join(' '),
      { rank, points },
    ]),
  );
}

async function pointsOn(rankingDate: string, player: string) {
  return (await rankingOn(rankingDate)).get(player)?.points;
}

describe('points of a player', () => {
  it('are the sum of the results in the tournaments that count', async () => {
    expect(await pointsOn(RANKING_DATE, 'Jana Nováková')).toBe(180);
  });

  it.each([
    ['the day before it starts', '2026-09-11', 0],
    ['on its first day', '2026-09-12', 0],
    ['the day after', '2026-09-13', 100],
  ])(
    'count a tournament only once it started before today: %s',
    async (_, today, points) => {
      // Amber Open 2026 started on 2026-09-12.
      expect(await pointsOn(today, 'Pieter Vries')).toBe(points);
    },
  );

  it.each([
    ['exactly three years ago', '2028-09-13', 80],
    ['a day more than three years ago', '2028-09-14', 0],
  ])(
    'count a tournament for three years: started %s',
    async (_, today, points) => {
      // Amber Open 2025 started on 2025-09-13.
      expect(await pointsOn(today, 'Hugo Moreau')).toBe(points);
    },
  );

  it('count only the two latest tournaments of a series, whatever they are called', async () => {
    // Novák has 100 from Willow Open 2024, 25 from 2025, and 20 from Willow Ricochet
    // Open 2026. Petra Szabó has only 2024.
    expect(await pointsOn('2026-08-29', 'Jan Novák')).toBe(125);
    expect(await pointsOn('2026-08-29', 'Petra Szabó')).toBe(65);

    expect(await pointsOn('2026-08-30', 'Jan Novák')).toBe(45);
    expect(await pointsOn('2026-08-30', 'Petra Szabó')).toBe(0);
  });

  it('bring no older tournament back for a player who missed the latest', async () => {
    // Bakker has 80 from Willow Open 2024 and 30 from 2025, and missed 2026.
    expect(await pointsOn(RANKING_DATE, 'Anna Bakker')).toBe(30);
  });

  it('do not change when a tournament starts that has no results yet', async () => {
    // Willow Open started again on 2026-10-10.
    expect(await pointsOn('2026-10-11', 'Jan Novák')).toBe(45);
  });
});

describe('rank of a player', () => {
  it('is shared by equal points, skips the next ones, and is missing without a result that counts', async () => {
    const ranking = await rankingOn(RANKING_DATE);

    const ranked = [...ranking]
      .filter(([, { rank }]) => rank !== null)
      .map(([player, { rank, points }]) => [rank, player, points])
      .sort(([a], [b]) => Number(a) - Number(b));
    expect(ranked).toHaveLength(9);
    expect(ranked).toEqual(
      expect.arrayContaining([
        [1, 'Jana Nováková', 180],
        [2, 'Pieter Vries', 100],
        [3, 'Arthur Hughes', 80],
        [3, 'Hugo Moreau', 80],
        [5, 'Tomáš Kovář jr.', 65],
        [6, 'Anna Szabó', 50],
        [7, 'Jan Novák', 45],
        [8, 'Lukas Wagner', 40],
        [9, 'Anna Bakker', 30],
      ]),
    );
    expect(ranking.get('Petra Szabó')).toEqual({ rank: null, points: 0 });
  });

  it('is the one among all players when a filter narrows them', async () => {
    const { data, error } = await supabase
      .rpc('players_sorted', { ui_language: 'en', ranking_date: RANKING_DATE })
      .select('surname, rank')
      .eq('surname', 'Moreau');

    expect(error).toBeNull();
    expect(data).toEqual([{ surname: 'Moreau', rank: 3 }]);
  });
});

it('answers the request of a frontend that knows no ranking', async () => {
  // Production gets the migration before the new frontend, and keeps it after a
  // rollback of the frontend.
  const { count, data, error } = await supabase
    .rpc('players_sorted', { ui_language: 'en' }, { count: 'exact', get: true })
    .select(
      'id, first_name, surname_prefix, surname, surname_suffix, nationality, sex, sort_position',
    )
    .order('sort_position', { ascending: true })
    .range(0, 24);

  expect(error).toBeNull();
  expect(count).toBe(100);
  expect(data?.map(({ sort_position }) => sort_position)).toEqual(
    Array.from({ length: 25 }, (_, index) => index + 1),
  );
});
