import { describe, expect, it } from 'vitest';

import { supabase } from '@/db/supabaseClient';

// The abuse case for the players RLS policy and revoked grants
// (docs/standards/security-standard.md): the browser's publishable key can read
// players but never write them.

// Postgres' "insufficient privilege": the grants refuse the write, as opposed to
// any other error (a renamed column, a failed constraint) that would also pass
// a bare "an error happened" check.
const INSUFFICIENT_PRIVILEGE = '42501';

// An id no player has, so an update or delete aimed at it changes nothing even
// if the grants regress. A revoked privilege is refused before any row is
// looked up, so the refusal is still the one asserted.
const NO_PLAYER_ID = -1;

// Postgres' "object not in prerequisite state": the nationalities view selects
// DISTINCT, so Postgres refuses to write through it before it checks any grant,
// and the refusal can never be 42501. The delete aims at a missing nationality,
// which no player has, so it would change nothing even if the view became
// writable.
const VIEW_NOT_WRITABLE = '55000';

async function snapshot() {
  const { count, error: countError } = await supabase
    .from('players')
    .select('id', { count: 'exact', head: true });
  if (countError) throw countError;

  const { data: sample, error: sampleError } = await supabase
    .from('players')
    .select('id, first_name, surname, nationality, sex')
    .order('id')
    .limit(1)
    .single();
  if (sampleError) throw sampleError;

  return { count, sample };
}

describe('players access with the publishable key', () => {
  it('reads the players', async () => {
    const { data, error } = await supabase
      .from('players')
      .select('id, surname');

    expect(error).toBeNull();
    expect(data?.length).toBeGreaterThan(0);
  });

  it('reads the sorted players and the nationalities', async () => {
    const sorted = await supabase
      .rpc('players_sorted', { ui_language: 'en', ranking_date: '2027-01-02' })
      .select('id')
      .limit(1);
    const nationalities = await supabase
      .from('player_nationalities')
      .select('nationality');

    expect(sorted.error).toBeNull();
    expect(sorted.data).toHaveLength(1);
    expect(nationalities.error).toBeNull();
    expect(nationalities.data?.length).toBeGreaterThan(0);
  });

  it('refuses a write through the nationalities view', async () => {
    const before = await snapshot();

    const { error } = await supabase
      .from('player_nationalities')
      .delete()
      .is('nationality', null);

    expect(error).toMatchObject({ code: VIEW_NOT_WRITABLE });
    expect(await snapshot()).toEqual(before);
  });

  it('refuses an insert and leaves the players unchanged', async () => {
    const before = await snapshot();

    const { error } = await supabase.from('players').insert({
      first_name: 'Intruder',
      surname: 'Insert',
      nationality: 'CZ',
      sex: 'male',
    });

    expect(error).toMatchObject({ code: INSUFFICIENT_PRIVILEGE });
    expect(await snapshot()).toEqual(before);
  });

  it('refuses an update and leaves the players unchanged', async () => {
    const before = await snapshot();

    const { error } = await supabase
      .from('players')
      .update({ surname: 'Changed' })
      .eq('id', NO_PLAYER_ID);

    expect(error).toMatchObject({ code: INSUFFICIENT_PRIVILEGE });
    expect(await snapshot()).toEqual(before);
  });

  it('refuses a delete and leaves the players unchanged', async () => {
    const before = await snapshot();

    const { error } = await supabase
      .from('players')
      .delete()
      .eq('id', NO_PLAYER_ID);

    expect(error).toMatchObject({ code: INSUFFICIENT_PRIVILEGE });
    expect(await snapshot()).toEqual(before);
  });
});
