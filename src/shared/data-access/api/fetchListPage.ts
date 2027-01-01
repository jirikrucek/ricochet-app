import type { PostgrestError } from '@supabase/supabase-js';

import { itemsPerPage } from '@/config/pagination';
import type { ListPage } from '@/shared/domain/types/listPage';
import { firstPage } from '@/shared/domain/types/listSearch';
import { withStatus } from './withStatus';

// PostgREST's answer to an offset beyond the total.
const rangeNotSatisfiable = 'PGRST103';

// `count` is the total from the response's Content-Range.
type RangeAnswer<TRow> = { count: number | null; status: number } & (
  { data: TRow[]; error: null } | { data: null; error: PostgrestError }
);

// One page of a list that the backend filters, sorts and pages (ADR 0020).
// `fetchRange` asks for the rows from one offset to another, both inclusive, with
// the exact count. A page beyond the last serves page 1.
export async function fetchListPage<TRow, TItem>({
  page,
  fetchRange,
  toItem,
  missingCountMessage,
}: {
  page: number;
  fetchRange: (from: number, to: number) => PromiseLike<RangeAnswer<TRow>>;
  toItem: (row: TRow) => TItem;
  missingCountMessage: string;
}): Promise<ListPage<TItem>> {
  const fetchFirstPage = () =>
    fetchListPage({ page: firstPage, fetchRange, toItem, missingCountMessage });

  const from = (page - 1) * itemsPerPage;
  const endExclusive = from + itemsPerPage;
  if (!Number.isSafeInteger(endExclusive) || from < 0) {
    return fetchFirstPage();
  }

  const { data, count, error, status } = await fetchRange(
    from,
    endExclusive - 1,
  );

  // A page beyond the last only shows up here, once the total is known. An offset
  // past the total is an error, but one exactly at the total is an empty answer.
  if (
    page > firstPage &&
    (error?.code === rangeNotSatisfiable || data?.length === 0)
  ) {
    return fetchFirstPage();
  }

  if (error) {
    throw withStatus(error, status);
  }

  if (count === null) {
    throw new Error(missingCountMessage);
  }

  return {
    rows: data.map(toItem),
    total: count,
    page,
    pageCount: Math.max(1, Math.ceil(count / itemsPerPage)),
  };
}
