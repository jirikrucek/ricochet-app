export type ListPage<TItem> = {
  // The items on the effective page.
  rows: TItem[];
  // Items matching the filters, across all pages.
  total: number;
  // The effective page: 1 when the requested page is beyond the last.
  page: number;
  pageCount: number;
};
