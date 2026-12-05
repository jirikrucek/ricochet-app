// Puts the response's HTTP status on a Supabase error, 0 when the request got
// no answer, so the query client can tell whether a retry can help
// (src/lib/queryClient.ts).
export function withStatus<TError extends object>(
  error: TError,
  status: number,
): TError & { status: number } {
  return Object.assign(error, { status });
}
