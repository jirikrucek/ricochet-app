import type { Tournament } from './tournament';

// Mock data builder for unit tests (docs/standards/testing-standard.md). Fictional
// tournaments only.

let nextId = 1;

export function buildTournament(
  overrides: Partial<Tournament> = {},
): Tournament {
  return {
    id: nextId++,
    name: 'Example Open',
    hostCountry: 'CZ',
    startDate: '2026-09-12',
    endDate: '2026-09-13',
    ...overrides,
  };
}
