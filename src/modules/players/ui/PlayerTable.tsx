import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';

import type { Player } from '@/modules/players/domain/types/player';
import type { SortDirection } from '@/shared/domain/types/listSearch';
import { formatSurname } from '@/shared/domain/utils/formatSurname';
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

// Cells wrap instead of scrolling, so the table fits a 320px viewport, and a phone
// narrows their side padding to leave the names more room.
const cellClassName = 'px-xs whitespace-normal wrap-break-word tablet:px-sm';
const numberColumnClassName = `w-(--spacing-section) tablet:w-24 ${cellClassName}`;

export function PlayerTable({
  tableRef,
  captionRef,
  rows,
  sort,
  onToggleSort,
}: {
  tableRef: Ref<HTMLTableElement>;
  captionRef: Ref<HTMLTableCaptionElement>;
  rows: Player[];
  sort: SortDirection;
  onToggleSort: () => void;
}) {
  const { t } = useTranslation();

  return (
    // scroll-mt keeps the table's top clear of the sticky top nav.
    <Table ref={tableRef} className="table-fixed scroll-mt-nav-height">
      <TableCaption ref={captionRef} tabIndex={-1} className="sr-only">
        {t('players.caption')}
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className={numberColumnClassName}>
            {t('players.columns.rank')}
          </TableHead>
          <SortableColumnHeader
            direction={sort}
            onSort={onToggleSort}
            className={cellClassName}
          >
            {t('players.columns.surname')}
          </SortableColumnHeader>
          <TableHead className={`hidden tablet:table-cell ${cellClassName}`}>
            {t('players.columns.firstName')}
          </TableHead>
          {/* On a phone the column is only as wide as the flag needs, so its heading is
              for screen readers alone. */}
          <TableHead
            className={`w-(--spacing-xxl) tablet:w-24 ${cellClassName}`}
          >
            <span className="sr-only tablet:not-sr-only">
              {t('players.columns.nationality')}
            </span>
          </TableHead>
          <TableHead className={`text-right ${numberColumnClassName}`}>
            {t('players.columns.points')}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((player) => (
          <TableRow key={player.id}>
            <TableCell className={cellClassName}>
              {player.rank ?? (
                <>
                  <span aria-hidden="true">–</span>
                  <span className="sr-only">{t('players.noRank')}</span>
                </>
              )}
            </TableCell>
            <TableCell className={cellClassName}>
              {formatSurname(player)}
              {/* A phone has no First name column. */}
              <div className="tablet:hidden">{player.firstName}</div>
            </TableCell>
            <TableCell className={`hidden tablet:table-cell ${cellClassName}`}>
              {player.firstName}
            </TableCell>
            <TableCell className={cellClassName}>
              <CountryFlag countryCode={player.nationality} />
            </TableCell>
            <TableCell className={`text-right ${cellClassName}`}>
              {player.points}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
