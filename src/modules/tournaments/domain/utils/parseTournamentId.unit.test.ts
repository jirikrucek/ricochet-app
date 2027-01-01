import { describe, expect, it } from 'vitest';

import { parseTournamentId } from './parseTournamentId';

describe('parseTournamentId', () => {
  it.each([
    ['1', 1],
    ['120', 120],
  ])('reads %s', (text, id) => {
    expect(parseTournamentId(text)).toBe(id);
  });

  it.each([
    '',
    'abc',
    '0',
    '-1',
    '017',
    '1.5',
    '1e3',
    ' 1',
    '9007199254740992',
  ])('refuses "%s"', (text) => {
    expect(parseTournamentId(text)).toBeUndefined();
  });
});
