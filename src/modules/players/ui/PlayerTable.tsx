import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';

import type { Player } from '@/modules/players/domain/types/player';
import { formatSurname } from '@/modules/players/domain/utils/formatSurname';
import type { SortDirection } from '@/shared/domain/types/listSearch';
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
          <SortableColumnHeader
            direction={sort}
            onSort={onToggleSort}
            className={cellClassName}
          >
            {t('players.columns.surname')}
          </SortableColumnHeader>
          <TableHead className={cellClassName}>
            {t('players.columns.firstName')}
          </TableHead>
          <TableHead className={`w-24 ${cellClassName}`}>
            {t('players.columns.nationality')}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((player) => (
          <TableRow key={player.id}>
            <TableCell className={cellClassName}>
              {formatSurname(player)}
            </TableCell>
            <TableCell className={cellClassName}>{player.firstName}</TableCell>
            <TableCell>
              <CountryFlag countryCode={player.nationality} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
