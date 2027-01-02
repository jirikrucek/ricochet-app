import { useTranslation } from 'react-i18next';

import type { TournamentResult } from '@/modules/tournaments/domain/types/tournamentResult';
import { formatSurname } from '@/shared/domain/utils/formatSurname';
import { CountryFlag } from '@/shared/ui/CountryFlag';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/table';

// Cells wrap instead of scrolling, so the table fits a 320px viewport. The narrow side
// padding keeps the longest translated headings on one line.
const cellClassName = 'px-xs whitespace-normal wrap-break-word';

export function TournamentResultTable({
  labelledBy,
  results,
}: {
  // The id of the heading that names the table.
  labelledBy: string;
  results: TournamentResult[];
}) {
  const { t } = useTranslation();

  return (
    <Table aria-labelledby={labelledBy} className="table-fixed">
      <TableHeader>
        <TableRow>
          <TableHead className={`w-(--spacing-section) ${cellClassName}`}>
            {t('tournamentDetail.results.place')}
          </TableHead>
          <TableHead className={cellClassName}>
            {t('tournamentDetail.results.player')}
          </TableHead>
          {/* On a phone the column is only as wide as the flag needs, which leaves
              the names enough room, so its heading is for screen readers alone. */}
          <TableHead
            className={`w-(--spacing-xxl) tablet:w-24 ${cellClassName}`}
          >
            <span className="sr-only tablet:not-sr-only">
              {t('tournamentDetail.results.nationality')}
            </span>
          </TableHead>
          <TableHead
            className={`w-(--spacing-section) text-right ${cellClassName}`}
          >
            {t('tournamentDetail.results.points')}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {results.map(({ place, player, points }) => (
          <TableRow key={player.id}>
            <TableCell className={cellClassName}>{place}</TableCell>
            <TableCell className={cellClassName}>
              {player.firstName} {formatSurname(player)}
            </TableCell>
            <TableCell className={cellClassName}>
              <CountryFlag countryCode={player.nationality} />
            </TableCell>
            <TableCell className={`text-right ${cellClassName}`}>
              {points}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
