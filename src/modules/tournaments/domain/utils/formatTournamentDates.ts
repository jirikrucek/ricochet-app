import type { Tournament } from '@/modules/tournaments/domain/types/tournament';

// The exact days a tournament takes place on, such as "September 12 – 13, 2026", or
// one date when it lasts a day. Read in UTC, as formatTournamentMonths does.
export function formatTournamentDates(
  { startDate, endDate }: Pick<Tournament, 'startDate' | 'endDate'>,
  language: string,
) {
  return new Intl.DateTimeFormat(language, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).formatRange(new Date(startDate), new Date(endDate));
}
