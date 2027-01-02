import { describe, expect, it } from 'vitest';

import type { PlayerRow } from './playerRow';
import { buildPlayerRow } from './playerRowMocks';
import { toPlayer } from './toPlayer';

describe('toPlayer', () => {
  it('maps every field of a row', () => {
    const row = buildPlayerRow({
      id: 7,
      first_name: 'Pieter',
      surname_prefix: 'de',
      surname: 'Vries',
      surname_suffix: 'jr.',
      nationality: 'NL',
      sex: 'male',
      rank: 2,
      points: 100,
    });

    expect(toPlayer(row)).toEqual({
      id: 7,
      firstName: 'Pieter',
      surnamePrefix: 'de',
      surname: 'Vries',
      surnameSuffix: 'jr.',
      nationality: 'NL',
      sex: 'male',
      rank: 2,
      points: 100,
    });
  });

  it('leaves out a null surname prefix and suffix', () => {
    const player = toPlayer(
      buildPlayerRow({ surname_prefix: null, surname_suffix: null }),
    );

    expect(player).not.toHaveProperty('surnamePrefix');
    expect(player).not.toHaveProperty('surnameSuffix');
  });

  it('leaves out a null rank and keeps 0 points', () => {
    const player = toPlayer(buildPlayerRow({ rank: null, points: 0 }));

    expect(player).not.toHaveProperty('rank');
    expect(player.points).toBe(0);
  });

  it('rejects a rank of 0', () => {
    expect(() => toPlayer(buildPlayerRow({ rank: 0 }))).toThrow();
  });

  it('rejects negative points', () => {
    expect(() => toPlayer(buildPlayerRow({ points: -1 }))).toThrow();
  });

  it('rejects an unknown nationality', () => {
    // A database row can't hold another code; this guards against drift.
    expect(() =>
      toPlayer(
        buildPlayerRow({ nationality: 'ZZ' as PlayerRow['nationality'] }),
      ),
    ).toThrow();
  });

  it('rejects an unknown sex', () => {
    // A database row can't hold another sex; this guards against drift.
    expect(() =>
      toPlayer(buildPlayerRow({ sex: 'other' as PlayerRow['sex'] })),
    ).toThrow();
  });

  it('rejects an empty surname', () => {
    expect(() => toPlayer(buildPlayerRow({ surname: '' }))).toThrow();
  });
});
