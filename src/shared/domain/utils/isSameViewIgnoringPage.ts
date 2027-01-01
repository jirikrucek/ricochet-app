// True when the two views of a list differ at most in `page`. A change in any
// other field (sort, a filter) is a different view that restarts at
// page 1. Comparing every other key means a new field is covered by default.
export function isSameViewIgnoringPage<TView extends { page: number }>(
  a: TView,
  b: TView,
): boolean {
  return (Object.keys(a) as (keyof TView)[])
    .filter((key) => key !== 'page')
    .every((key) => a[key] === b[key]);
}
