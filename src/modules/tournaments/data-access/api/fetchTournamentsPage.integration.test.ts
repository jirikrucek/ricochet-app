import { describe, expect, it } from 'vitest';

import { itemsPerPage } from '@/config/pagination';
import { fetchTournamentsPage } from './fetchTournamentsPage';

describe('fetchTournamentsPage', () => {
  it('returns the first page with the total and the page count', async () => {
    const result = await fetchTournamentsPage('en');

    expect(result.rows).toHaveLength(itemsPerPage);
    expect(result).toMatchObject({ total: 30, page: 1, pageCount: 2 });
  });

  it('maps the rows to domain tournaments', async () => {
    const { rows } = await fetchTournamentsPage('en');

    expect(rows).toContainEqual({
      id: expect.any(Number),
      name: 'Amber Open',
      hostCountry: 'PL',
      startDate: '2026-09-12',
      endDate: '2026-09-13',
    });
  });

  it('lists the newest first, and the same end date by start date and then name', async () => {
    const { rows } = await fetchTournamentsPage('en');

    expect(rows.slice(0, 13).map(({ name }) => name)).toEqual([
      'Larch Open',
      'Juniper Cup',
      'Rowan Open',
      'Linden Cup',
      'Amber Open',
      'Willow Open',
      'Hazel Cup',
      'Poplar Open',
      'Chrpa Open',
      'Hvozd Cup',
      'Birch Cup',
      'Maple Cup',
      'Granite Open',
    ]);
  });
});
