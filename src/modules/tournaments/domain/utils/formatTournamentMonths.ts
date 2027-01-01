import type { Tournament } from '@/modules/tournaments/domain/types/tournament';

// The month a tournament takes place in, such as "September 2026", or both months
// when it ends in a later one than it starts. An ISO date is midnight UTC, so the
// months are read in UTC too, whatever the visitor's time zone.
export function formatTournamentMonths(
  { startDate, endDate }: Pick<Tournament, 'startDate' | 'endDate'>,
  language: string,
) {
  return new Intl.DateTimeFormat(language, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatRange(new Date(startDate), new Date(endDate));
}
