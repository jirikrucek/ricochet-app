import { describe, expect, it } from 'vitest';

import { buildTournament } from '@/modules/tournaments/domain/types/tournamentMocks';
import { formatTournamentDates } from './formatTournamentDates';

// Browsers and Node set a range with thin or plain spaces, depending on their
// locale data, and both read the same.
const datesOf = (startDate: string, endDate: string, language: string) =>
  formatTournamentDates(
    buildTournament({ startDate, endDate }),
    language,
  ).replace(/\s/g, ' ');

describe('formatTournamentDates', () => {
  it.each([
    ['en', 'September 12 – 13, 2026'],
    ['cs', '12.–13. 9. 2026'],
    ['de', '12.–13. September 2026'],
    ['pl', '12–13 września 2026'],
    ['nl', '12–13 september 2026'],
    ['hu', '2026. szeptember 12–13.'],
  ])('gives the first and the last day in %s', (language, dates) => {
    expect(datesOf('2026-09-12', '2026-09-13', language)).toBe(dates);
  });

  it.each([
    ['2026-01-31', '2026-02-01', 'January 31 – February 1, 2026'],
    ['2025-12-31', '2026-01-01', 'December 31, 2025 – January 1, 2026'],
  ])('names what differs from %s to %s', (startDate, endDate, dates) => {
    expect(datesOf(startDate, endDate, 'en')).toBe(dates);
  });

  it('gives a tournament of one day a single date', () => {
    expect(datesOf('2025-12-07', '2025-12-07', 'en')).toBe('December 7, 2025');
  });
});
