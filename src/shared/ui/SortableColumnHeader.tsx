import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import type { SortDirection } from '@/shared/domain/types/listSearch';
import { cn } from '@/ui/cn';
import { TableHead } from '@/ui/table';

const sortIndicators = {
  asc: { ariaSort: 'ascending', Icon: ArrowUpIcon },
  desc: { ariaSort: 'descending', Icon: ArrowDownIcon },
} as const;

// The header of a column the list can be sorted by, which changes the sort when
// activated. It shows the direction while the list is sorted by this column, and
// without a direction only that it can be sorted. In a column too narrow for both, the
// icon goes below the label.
export function SortableColumnHeader({
  direction,
  onSort,
  className,
  children,
}: {
  direction?: SortDirection;
  onSort: () => void;
  className?: string;
  children: ReactNode;
}) {
  const indicator = direction && sortIndicators[direction];
  const SortIcon = indicator?.Icon ?? ArrowUpDownIcon;

  return (
    <TableHead aria-sort={indicator?.ariaSort} className={className}>
      <button
        type="button"
        onClick={onSort}
        className="-mx-xs inline-flex flex-wrap items-center gap-x-xs rounded-xs px-xs text-left outline-none hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {children}
        <SortIcon
          aria-hidden="true"
          data-sort-indicator={indicator?.ariaSort}
          className={cn('size-base shrink-0', !indicator && 'text-muted')}
        />
      </button>
    </TableHead>
  );
}
