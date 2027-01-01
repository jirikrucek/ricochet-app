import { describe, expect, it } from 'vitest';

import { buildTournament } from '@/modules/tournaments/domain/types/tournamentMocks';
import { formatTournamentMonths } from './formatTournamentMonths';

// Browsers and Node set a range with thin or plain spaces, depending on their
// locale data, and both read the same.
const withPlainSpaces = (text: string) => text.replace(/\s/g, ' ');

describe('formatTournamentMonths', () => {
  it.each([
    ['en', 'September 2026'],
    ['cs', 'září 2026'],
    ['de', 'September 2026'],
    ['pl', 'wrzesień 2026'],
    ['nl', 'september 2026'],
    ['hu', '2026. szeptember'],
  ])('names the month once in %s', (language, months) => {
    const tournament = buildTournament({
      startDate: '2026-09-12',
      endDate: '2026-09-13',
    });

    expect(formatTournamentMonths(tournament, language)).toBe(months);
  });

  it.each([
    ['2026-01-31', '2026-02-01', 'January – February 2026'],
    ['2025-12-31', '2026-01-01', 'December 2025 – January 2026'],
  ])('names both months from %s to %s', (startDate, endDate, months) => {
    expect(
      withPlainSpaces(
        formatTournamentMonths(buildTournament({ startDate, endDate }), 'en'),
      ),
    ).toBe(months);
  });
});
