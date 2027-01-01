import { describe, expect, it } from 'vitest';

import { tournamentOverviewSearchSchema } from './tournamentOverviewSearch';

const parse = (search: Record<string, unknown>) =>
  tournamentOverviewSearchSchema.parse(search);

describe('tournamentOverviewSearchSchema', () => {
  it('defaults to the newest first', () => {
    expect(parse({})).toEqual({ sort: 'date', direction: 'desc' });
  });

  it('keeps valid values', () => {
    const search = { sort: 'name', direction: 'asc' };

    expect(parse(search)).toEqual(search);
  });

  it.each([
    [
      { sort: 'venue', direction: 'asc' },
      { sort: 'date', direction: 'asc' },
    ],
    [
      { sort: 'name', direction: 'up' },
      { sort: 'name', direction: 'desc' },
    ],
  ])('replaces only the invalid value in %j', (search, expected) => {
    expect(parse(search)).toEqual(expected);
  });
});
