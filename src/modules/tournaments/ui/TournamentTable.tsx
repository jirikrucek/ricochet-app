import { useTranslation } from 'react-i18next';

import type { Tournament } from '@/modules/tournaments/domain/types/tournament';
import { formatTournamentMonths } from '@/modules/tournaments/domain/utils/formatTournamentMonths';
import { CountryFlag } from '@/shared/ui/CountryFlag';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/table';

// Cells wrap instead of scrolling, so the table fits a 320px viewport.
const cellClassName = 'whitespace-normal wrap-break-word';

export function TournamentTable({
  rows,
  locale,
}: {
  rows: Tournament[];
  locale: string;
}) {
  const { t } = useTranslation();

  return (
    <Table className="table-fixed">
      <TableCaption className="sr-only">
        {t('tournaments.caption')}
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className={cellClassName}>
            {t('tournaments.columns.name')}
          </TableHead>
          <TableHead className={cellClassName}>
            {t('tournaments.columns.date')}
          </TableHead>
          <TableHead className={`w-24 ${cellClassName}`}>
            {t('tournaments.columns.country')}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((tournament) => (
          <TableRow key={tournament.id}>
            <TableCell className={cellClassName}>{tournament.name}</TableCell>
            <TableCell className={cellClassName}>
              {formatTournamentMonths(tournament, locale)}
            </TableCell>
            <TableCell>
              <CountryFlag countryCode={tournament.hostCountry} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
