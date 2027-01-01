import type { TournamentDetailRow } from './tournamentDetailRow';

// Mock row for unit tests of the detail page's mapping
// (docs/standards/testing-standard.md). Fictional tournaments only.
export function buildTournamentDetailRow(
  overrides: Partial<TournamentDetailRow> = {},
): TournamentDetailRow {
  return {
    id: 1,
    name: 'Example Open',
    host_country: 'CZ',
    start_date: '2026-09-12',
    end_date: '2026-09-13',
    venue_name: 'Example Sports Hall',
    venue_map_url: 'https://maps.example.com/example-sports-hall',
    ...overrides,
  };
}
