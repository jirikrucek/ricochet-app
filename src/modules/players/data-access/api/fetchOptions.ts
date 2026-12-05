import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/db/supabase.types';

// `client` lets a test pass in a fake. `signal` is the query's, so leaving a
// view aborts its request.
export type FetchOptions = {
  client?: SupabaseClient<Database>;
  signal?: AbortSignal;
};
