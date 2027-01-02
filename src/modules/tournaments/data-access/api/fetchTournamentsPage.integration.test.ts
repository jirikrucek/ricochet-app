import { describe, expect, it } from 'vitest';

import { itemsPerPage } from '@/config/pagination';
import {
  tournamentOverviewSearchDefaults,
  type TournamentOverviewView,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { fetchTournamentsPage } from './fetchTournamentsPage';

const fetchView = (
  overrides: Partial<TournamentOverviewView> = {},
  language = 'en',
) =>
  fetchTournamentsPage(
    { ...tournamentOverviewSearchDefaults, ...overrides },
    language,
  );

// The first tournaments of a view, each as its name and end date.
async function firstOf(
  count: number,
  overrides: Partial<TournamentOverviewView>,
) {
  const { rows } = await fetchView(overrides);
  return rows.slice(0, count).map(({ name, endDate }) => `${name} ${endDate}`);
}

describe('fetchTournamentsPage', () => {
  it('returns the first page with the total and the page count', async () => {
    const result = await fetchView();

    expect(result.rows).toHaveLength(itemsPerPage);
    expect(result).toMatchObject({ total: 30, page: 1, pageCount: 2 });
  });

  it('maps the rows to domain tournaments', async () => {
    const { rows } = await fetchView();

    expect(rows).toContainEqual({
      id: expect.any(Number),
      name: 'Amber Open',
      hostCountry: 'PL',
      startDate: '2026-09-12',
      endDate: '2026-09-13',
    });
  });
});

describe('fetchTournamentsPage sorted by date', () => {
  it('lists the newest first, and the same end date by start date and then name', async () => {
    expect(await firstOf(13, {})).toEqual([
      'Larch Open 2026-11-22',
      'Juniper Cup 2026-10-25',
      'Willow Open 2026-10-11',
      'Linden Cup 2026-09-27',
      'Amber Open 2026-09-13',
      'Willow Ricochet Open 2026-08-30',
      'Hazel Cup 2026-07-05',
      'Poplar Open 2026-06-21',
      'Chrpa Open 2026-06-07',
      'Hvozd Cup 2026-05-24',
      'Birch Cup 2026-05-10',
      'Maple Cup 2026-05-10',
      'Granite Open 2026-05-10',
    ]);
  });

  it('reverses every key when ascending', async () => {
    const oldestFirst = await firstOf(25, { direction: 'asc' });

    expect(oldestFirst.slice(0, 2)).toEqual([
      'Willow Open 2024-09-01',
      'Basalt Cup 2025-01-19',
    ]);
    expect(
      oldestFirst.filter((tournament) => tournament.endsWith('2026-05-10')),
    ).toEqual([
      'Granite Open 2026-05-10',
      'Maple Cup 2026-05-10',
      'Birch Cup 2026-05-10',
    ]);
  });
});

describe('fetchTournamentsPage sorted by name', () => {
  it('lists A to Z, with the newest edition of a name first', async () => {
    expect(await firstOf(5, { sort: 'name', direction: 'asc' })).toEqual([
      'Alder Open 2026-04-12',
      'Alder Open 2025-04-13',
      'Amber Open 2026-09-13',
      'Amber Open 2025-09-14',
      'Aspen Open 2025-12-07',
    ]);
  });

  it('reverses every key when descending', async () => {
    expect(await firstOf(3, { sort: 'name', direction: 'desc' })).toEqual([
      'Willow Ricochet Open 2026-08-30',
      'Willow Open 2024-09-01',
      'Willow Open 2025-08-31',
    ]);
  });

  it.each([
    ['cs', ['Hvozd Cup', 'Chrpa Open']],
    ['en', ['Chrpa Open', 'Hvozd Cup']],
    // An unsupported language, which falls back to English.
    ["x'; drop table tournaments; --", ['Chrpa Open', 'Hvozd Cup']],
  ])('follows the collation of the UI language %s', async (language, names) => {
    const { rows } = await fetchView(
      { sort: 'name', direction: 'asc' },
      language,
    );

    expect(
      rows.map(({ name }) => name).filter((name) => names.includes(name)),
    ).toEqual(names);
  });
});

describe('fetchTournamentsPage filtered by host country', () => {
  it('returns and counts only the tournaments in the country, in the sort order', async () => {
    const result = await fetchView({ country: 'HU' });

    expect(result).toMatchObject({ total: 3, page: 1, pageCount: 1 });
    expect(
      result.rows.map(({ endDate, hostCountry }) => [endDate, hostCountry]),
    ).toEqual([
      ['2026-07-05', 'HU'],
      ['2026-03-29', 'HU'],
      ['2025-03-30', 'HU'],
    ]);
  });

  it('answers a country without tournaments with an empty page', async () => {
    expect(await fetchView({ country: 'FR' })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });
});

describe('fetchTournamentsPage paging', () => {
  it('lists every tournament exactly once across the pages', async () => {
    const first = await fetchView();
    const second = await fetchView({ page: 2 });

    expect(second).toMatchObject({ total: 30, page: 2, pageCount: 2 });
    expect(second.rows).toHaveLength(5);
    expect(
      new Set([...first.rows, ...second.rows].map(({ id }) => id)).size,
    ).toBe(30);
  });

  it('falls back to page 1 for a page beyond the last', async () => {
    expect(await fetchView({ page: 9 })).toEqual(await fetchView());
  });
});
