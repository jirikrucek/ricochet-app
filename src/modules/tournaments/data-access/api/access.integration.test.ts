import { describe, expect, it } from 'vitest';

import { supabase } from '@/db/supabaseClient';

// The abuse case for the tournaments RLS policy and revoked grants
// (docs/standards/security-standard.md): the browser's publishable key can read
// tournaments but never write them.

// Postgres' "insufficient privilege": the grants refuse the write, as opposed to
// any other error that would also pass a bare "an error happened" check.
const INSUFFICIENT_PRIVILEGE = '42501';

// An id no tournament has, so an update or delete aimed at it changes nothing
// even if the grants regress.
const NO_TOURNAMENT_ID = -1;

// Postgres' "object not in prerequisite state": the host countries view selects
// DISTINCT, so Postgres refuses to write through it before it checks any grant.
const VIEW_NOT_WRITABLE = '55000';

async function snapshot() {
  const { data, error } = await supabase
    .from('tournaments')
    .select('*')
    .order('id');
  if (error) throw error;
  return data;
}

describe('tournaments access with the publishable key', () => {
  it('reads the tournaments, the sorted tournaments and the host countries', async () => {
    const tournaments = await supabase.from('tournaments').select('id');
    const sorted = await supabase
      .rpc('tournaments_sorted', { ui_language: 'en' })
      .select('id');
    const countries = await supabase
      .from('tournament_host_countries')
      .select('host_country');

    expect(tournaments.error).toBeNull();
    expect(tournaments.data).toHaveLength(30);
    expect(sorted.error).toBeNull();
    expect(sorted.data).toHaveLength(30);
    expect(countries.error).toBeNull();
    expect(countries.data?.length).toBeGreaterThan(0);
  });

  it.each([
    [
      'an insert',
      INSUFFICIENT_PRIVILEGE,
      () =>
        supabase.from('tournaments').insert({
          name: 'Intruder Open',
          series_id: 1,
          host_country: 'CZ',
          start_date: '2026-01-01',
          end_date: '2026-01-02',
          venue_name: 'Intruder Hall',
          venue_map_url: 'https://maps.example.com/intruder-hall',
        }),
    ],
    [
      'an update',
      INSUFFICIENT_PRIVILEGE,
      () =>
        supabase
          .from('tournaments')
          .update({ name: 'Changed' })
          .eq('id', NO_TOURNAMENT_ID),
    ],
    [
      'a delete',
      INSUFFICIENT_PRIVILEGE,
      () => supabase.from('tournaments').delete().eq('id', NO_TOURNAMENT_ID),
    ],
    [
      'a write through the host countries view',
      VIEW_NOT_WRITABLE,
      () =>
        supabase
          .from('tournament_host_countries')
          .delete()
          .is('host_country', null),
    ],
  ])(
    'refuses %s and leaves the tournaments unchanged',
    async (_, code, write) => {
      const before = await snapshot();

      const { error } = await write();

      expect(error).toMatchObject({ code });
      expect(await snapshot()).toEqual(before);
    },
  );
});
