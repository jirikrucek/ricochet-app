import { describe, expect, it } from 'vitest';

import { tournamentOverviewSearchSchema } from './tournamentOverviewSearch';

const parse = (search: Record<string, unknown>) =>
  tournamentOverviewSearchSchema.parse(search);

const defaults = { sort: 'date', direction: 'desc', country: 'all', page: 1 };
const valid = { sort: 'name', direction: 'asc', country: 'PL', page: 2 };

describe('tournamentOverviewSearchSchema', () => {
  it('defaults to the newest first, in every country, from page 1', () => {
    expect(parse({})).toEqual(defaults);
  });

  it('keeps valid values', () => {
    expect(parse(valid)).toEqual(valid);
  });

  it.each([
    ['sort', 'venue', 'date'],
    ['direction', 'up', 'desc'],
    ['country', 'XX', 'all'],
    ['page', 0, 1],
  ])('replaces only an invalid %s', (param, value, expected) => {
    expect(parse({ ...valid, [param]: value })).toEqual({
      ...valid,
      [param]: expected,
    });
  });
});
