import * as z from 'zod/mini';

// What the search params of every list have in common (ADR 0032). A list's own
// schema adds its filters and its defaults.
export const sortDirections = ['asc', 'desc'] as const;
export type SortDirection = (typeof sortDirections)[number];

// A filter that is either one value or "all" (no filtering).
export const all = 'all';
export type OrAll<TValue> = TValue | typeof all;

export const orAll = <TSchema extends z.ZodMiniType>(schema: TSchema) =>
  z.union([schema, z.literal(all)]);

export const firstPage = 1;

// An out-of-range page is valid here; fetchListPage falls back to page 1 once the
// backend knows the total.
export const pageSchema = z.catch(
  z._default(z.int().check(z.positive()), firstPage),
  firstPage,
);
