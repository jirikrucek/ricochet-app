import { useEffect, useRef, useState } from 'react';

import type { PlayerOverviewView } from '@/modules/players/domain/types/playerOverviewSearch';
import { isSameViewIgnoringPage } from '@/modules/players/domain/utils/isSameViewIgnoringPage';

// After the visitor changes the page (a page link, Previous/Next, back or
// forward), scroll to the top of the table, focus its caption, and announce
// the new summary. Filter actions handle their own focus and announcement,
// including Apply when only the page changed. Skipped on first render.
//
// `isShowingPreviousPage` holds this back while the rows of the last view stay on
// screen, so what it compares is always a view with its own rows: the search changes
// first, and the page only once the backend has answered.
export function usePageChangeOrientation(
  search: PlayerOverviewView,
  page: number,
  summary: string,
  isShowingPreviousPage: boolean,
  isFilterDestination: boolean,
) {
  const tableRef = useRef<HTMLTableElement>(null);
  const captionRef = useRef<HTMLTableCaptionElement>(null);
  const [announcement, setAnnouncement] = useState('');
  const previous = useRef({ search, page });

  useEffect(() => {
    if (isShowingPreviousPage) return;

    const before = previous.current;
    previous.current = { search, page };
    if (isFilterDestination || !isSameViewIgnoringPage(before.search, search)) {
      setAnnouncement('');
      return;
    }
    if (before.page === page) return;

    tableRef.current?.scrollIntoView({ block: 'start' });
    captionRef.current?.focus({ preventScroll: true });
    setAnnouncement(summary);
  }, [search, page, summary, isShowingPreviousPage, isFilterDestination]);

  return { tableRef, captionRef, announcement };
}
