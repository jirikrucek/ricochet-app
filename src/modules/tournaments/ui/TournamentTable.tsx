import type { ReactNode, Ref } from 'react';
import { useTranslation } from 'react-i18next';

import type { Tournament } from '@/modules/tournaments/domain/types/tournament';
import type {
  TournamentOverviewView,
  TournamentSort,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { formatTournamentMonths } from '@/modules/tournaments/domain/utils/formatTournamentMonths';
import { CountryFlag } from '@/shared/ui/CountryFlag';
import { SortableColumnHeader } from '@/shared/ui/SortableColumnHeader';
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
  tableRef,
  captionRef,
  rows,
  renderName,
  locale,
  sort,
  direction,
  onSort,
}: {
  tableRef: Ref<HTMLTableElement>;
  captionRef: Ref<HTMLTableCaptionElement>;
  rows: Tournament[];
  // The name as a link to the tournament's page.
  renderName: (tournament: Tournament) => ReactNode;
  locale: string;
  onSort: (column: TournamentSort) => void;
} & Pick<TournamentOverviewView, 'sort' | 'direction'>) {
  const { t } = useTranslation();

  const sortable = (column: TournamentSort) => ({
    direction: sort === column ? direction : undefined,
    onSort: () => onSort(column),
    className: cellClassName,
  });

  return (
    // scroll-mt keeps the table's top clear of the sticky top nav.
    <Table ref={tableRef} className="table-fixed scroll-mt-nav-height">
      <TableCaption ref={captionRef} tabIndex={-1} className="sr-only">
        {t('tournaments.caption')}
      </TableCaption>
      <TableHeader>
        <TableRow>
          <SortableColumnHeader {...sortable('name')}>
            {t('tournaments.columns.name')}
          </SortableColumnHeader>
          <SortableColumnHeader {...sortable('date')}>
            {t('tournaments.columns.date')}
          </SortableColumnHeader>
          <TableHead className={`w-24 ${cellClassName}`}>
            {t('tournaments.columns.country')}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((tournament) => (
          <TableRow key={tournament.id}>
            <TableCell className={cellClassName}>
              {renderName(tournament)}
            </TableCell>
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
