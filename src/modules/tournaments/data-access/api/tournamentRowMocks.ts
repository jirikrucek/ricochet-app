import type { TournamentRow } from './tournamentRow';

// Mock rows for unit tests of the tournaments api's mapping
// (docs/standards/testing-standard.md). Fictional tournaments only.

let nextId = 1;

export function buildTournamentRow(
  overrides: Partial<TournamentRow> = {},
): TournamentRow {
  return {
    id: nextId++,
    name: 'Example Open',
    host_country: 'CZ',
    start_date: '2026-09-12',
    end_date: '2026-09-13',
    ...overrides,
  };
}
