import type { TournamentResultRow } from './tournamentResultRow';

// Mock row for unit tests of the results' mapping
// (docs/standards/testing-standard.md). Fictional players only.
export function buildTournamentResultRow({
  player,
  ...overrides
}: Partial<Omit<TournamentResultRow, 'player'>> & {
  player?: Partial<TournamentResultRow['player']>;
} = {}): TournamentResultRow {
  return {
    place: 1,
    points: 100,
    player: {
      id: 1,
      first_name: 'Example',
      surname_prefix: null,
      surname: 'Player',
      surname_suffix: null,
      nationality: 'CZ',
      ...player,
    },
    ...overrides,
  };
}
