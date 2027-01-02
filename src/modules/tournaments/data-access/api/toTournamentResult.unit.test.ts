import { describe, expect, it } from 'vitest';

import { toTournamentResult } from './toTournamentResult';
import type { TournamentResultRow } from './tournamentResultRow';
import { buildTournamentResultRow } from './tournamentResultRowMocks';

describe('toTournamentResult', () => {
  it('maps every field of a row', () => {
    const row = buildTournamentResultRow({
      place: 3,
      points: 65,
      player: {
        id: 7,
        first_name: 'Thijs',
        surname_prefix: 'van den',
        surname: 'Berg',
        surname_suffix: 'jr.',
        nationality: 'NL',
      },
    });

    expect(toTournamentResult(row)).toEqual({
      place: 3,
      points: 65,
      player: {
        id: 7,
        firstName: 'Thijs',
        surnamePrefix: 'van den',
        surname: 'Berg',
        surnameSuffix: 'jr.',
        nationality: 'NL',
      },
    });
  });

  it('leaves out the surname parts a player does not have', () => {
    const { player } = toTournamentResult(buildTournamentResultRow());

    expect(player).not.toHaveProperty('surnamePrefix');
    expect(player).not.toHaveProperty('surnameSuffix');
  });

  it('accepts a last place without points', () => {
    const row = buildTournamentResultRow({ place: 43, points: 0 });

    expect(toTournamentResult(row)).toMatchObject({ place: 43, points: 0 });
  });

  it.each<[string, TournamentResultRow]>([
    ['a place of 0', buildTournamentResultRow({ place: 0 })],
    ['negative points', buildTournamentResultRow({ points: -1 })],
    ['an empty surname', buildTournamentResultRow({ player: { surname: '' } })],
    [
      'a country code the app does not know',
      buildTournamentResultRow({ player: { nationality: 'XX' as 'CZ' } }),
    ],
  ])('rejects %s', (_, row) => {
    expect(() => toTournamentResult(row)).toThrow();
  });
});
