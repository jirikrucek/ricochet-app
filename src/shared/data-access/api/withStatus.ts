import { PostgrestError } from '@supabase/supabase-js';

// Turns the plain object supabase-js answers with into a real error, so its report
// has a message and the query's stack, and puts the response's HTTP status on it, 0
// when the request got no answer, so the query client can tell whether a retry can
// help (src/lib/queryClient.ts).
export function withStatus(
  error: PostgrestError,
  status: number,
): PostgrestError & { status: number } {
  return Object.assign(new PostgrestError(error), { status });
}
