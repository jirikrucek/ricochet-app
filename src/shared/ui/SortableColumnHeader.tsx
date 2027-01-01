import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import type { SortDirection } from '@/shared/domain/types/listSearch';
import { TableHead } from '@/ui/table';

// The header of a column the list is sorted by, which shows the direction and
// changes the sort when activated.
export function SortableColumnHeader({
  direction,
  onSort,
  className,
  children,
}: {
  direction: SortDirection;
  onSort: () => void;
  className?: string;
  children: ReactNode;
}) {
  const SortIcon = direction === 'asc' ? ArrowUpIcon : ArrowDownIcon;
  const ariaSort = direction === 'asc' ? 'ascending' : 'descending';

  return (
    <TableHead aria-sort={ariaSort} className={className}>
      <button
        type="button"
        onClick={onSort}
        className="-mx-xs inline-flex items-center gap-xs rounded-xs px-xs text-left outline-none hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {children}
        <SortIcon
          aria-hidden="true"
          data-sort-indicator={ariaSort}
          className="size-base shrink-0"
        />
      </button>
    </TableHead>
  );
}
