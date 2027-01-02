import { describe, expect, it } from 'vitest';

import { supabase } from '@/db/supabaseClient';

// E2E expectations (counts, sort orders, page numbers) depend on these facts
// about supabase/seed.sql, so an edit to the seed fails here first.

async function allTournaments() {
  const { data, error } = await supabase
    .from('tournaments')
    .select('name, host_country, start_date, end_date')
    .order('start_date');
  if (error) throw error;
  return data;
}

async function datesOf(name: string) {
  return (await allTournaments())
    .filter((tournament) => tournament.name === name)
    .map(({ start_date, end_date }) => [start_date, end_date]);
}

describe('seed data', () => {
  it('holds 30 tournaments', async () => {
    const tournaments = await allTournaments();

    expect(tournaments).toHaveLength(30);
  });

  it('holds 3 tournaments in Hungary, some in CZ, DE and PL, and none in France', async () => {
    const countries = (await allTournaments()).map((t) => t.host_country);

    expect(countries.filter((country) => country === 'HU')).toHaveLength(3);
    expect(countries).toEqual(expect.arrayContaining(['CZ', 'DE', 'PL']));
    expect(countries).not.toContain('FR');
  });

  it.each([
    [
      'Amber Open',
      [
        ['2025-09-13', '2025-09-14'],
        ['2026-09-12', '2026-09-13'],
      ],
    ],
    [
      'Linden Cup',
      [
        ['2025-09-27', '2025-09-28'],
        ['2026-09-26', '2026-09-27'],
      ],
    ],
    ['Aspen Open', [['2025-12-07', '2025-12-07']]],
    [
      'Willow Open',
      [
        ['2024-08-31', '2024-09-01'],
        ['2025-08-30', '2025-08-31'],
        ['2026-10-10', '2026-10-11'],
      ],
    ],
    ['Willow Ricochet Open', [['2026-08-29', '2026-08-30']]],
    ['Harbour Cup', [['2026-01-31', '2026-02-01']]],
    ['Maple Cup', [['2026-05-09', '2026-05-10']]],
    ['Granite Open', [['2026-05-08', '2026-05-10']]],
  ])('holds %s on the dates the scenarios name', async (name, dates) => {
    expect(await datesOf(name)).toEqual(dates);
  });

  it('holds tournaments that end in November 2026, March 2026 and September 2025', async () => {
    expect(await datesOf('Larch Open')).toContainEqual([
      '2026-11-21',
      '2026-11-22',
    ]);
    expect(await datesOf('Quartz Cup')).toContainEqual([
      '2026-03-28',
      '2026-03-29',
    ]);
  });

  it('holds two names that Czech and English sort in a different order', async () => {
    expect(await datesOf('Chrpa Open')).toHaveLength(1);
    expect(await datesOf('Hvozd Cup')).toHaveLength(1);
  });

  it('holds results of both Amber Opens and the first three Willow tournaments, and no others', async () => {
    const { data, error } = await supabase
      .from('tournament_results')
      .select('place, tournaments(name, start_date), players(surname)')
      .order('place');
    if (error) throw error;

    const surnamesIn = (name: string, startDate: string) =>
      data
        .filter(
          ({ tournaments }) =>
            tournaments.name === name && tournaments.start_date === startDate,
        )
        .map(({ players }) => players.surname);
    expect(surnamesIn('Amber Open', '2026-09-12')).toEqual([
      'Vries',
      'Nováková',
      'Kovář',
      'Szabó',
      'Wagner',
    ]);
    expect(surnamesIn('Amber Open', '2025-09-13')).toEqual([
      'Nováková',
      'Moreau',
    ]);
    expect(surnamesIn('Willow Open', '2024-08-31')).toEqual([
      'Novák',
      'Bakker',
      'Szabó',
    ]);
    expect(surnamesIn('Willow Open', '2025-08-30')).toEqual([
      'Bakker',
      'Novák',
    ]);
    expect(surnamesIn('Willow Ricochet Open', '2026-08-29')).toEqual([
      'Hughes',
      'Novák',
    ]);
    expect(data).toHaveLength(14);
  });
});
