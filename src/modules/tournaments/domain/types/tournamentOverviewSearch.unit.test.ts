import { describe, expect, it } from 'vitest';

import { tournamentOverviewSearchSchema } from './tournamentOverviewSearch';

const parse = (search: Record<string, unknown>) =>
  tournamentOverviewSearchSchema.parse(search);

const defaults = { sort: 'date', direction: 'desc', country: 'all' };
const valid = { sort: 'name', direction: 'asc', country: 'PL' };

describe('tournamentOverviewSearchSchema', () => {
  it('defaults to the newest first, in every country', () => {
    expect(parse({})).toEqual(defaults);
  });

  it('keeps valid values', () => {
    expect(parse(valid)).toEqual(valid);
  });

  it.each([
    ['sort', 'venue', 'date'],
    ['direction', 'up', 'desc'],
    ['country', 'XX', 'all'],
  ])('replaces only an invalid %s', (param, value, expected) => {
    expect(parse({ ...valid, [param]: value })).toEqual({
      ...valid,
      [param]: expected,
    });
  });
});
