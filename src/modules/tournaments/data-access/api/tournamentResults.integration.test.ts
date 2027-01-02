import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
// eslint-disable-next-line no-restricted-imports -- tests/support is outside the src/ alias.
import { localSupabaseDbUrl } from '../../../../../tests/support/localSupabaseEnv';

import { supabase } from '@/db/supabaseClient';

// LIKE copies the live constraints and indexes, and names the indexes after the copy.
// Inserts go only into a connection-local table, so even a regression cannot change
// the shared seed. LIKE leaves out foreign keys and policies, so those come from the
// catalog.
const exerciseConstraints = `
do $$
declare
  invalid record;
  failed_constraint text;
begin
  create temporary table results_probe
    (like public.tournament_results including all) on commit drop;

  insert into pg_temp.results_probe (tournament_id, player_id, place, points)
    values (1, 1, 1, 800), (1, 2, 2, 400), (2, 1, 1, 800);

  for invalid in
    select * from (values
      (1, 3, 300, 'results_probe_pkey'),
      (3, 1, 800, 'results_probe_tournament_id_place_key'),
      (3, 0, 800, 'tournament_results_place_positive'),
      (3, 3, -1, 'tournament_results_points_not_negative')
    ) as cases(player_id, place, points, constraint_name)
  loop
    begin
      insert into pg_temp.results_probe (tournament_id, player_id, place, points)
        values (1, invalid.player_id, invalid.place, invalid.points);
      raise exception 'Expected % to reject the insert', invalid.constraint_name;
    exception when unique_violation or check_violation then
      get stacked diagnostics failed_constraint = constraint_name;
      if failed_constraint <> invalid.constraint_name then raise; end if;
    end;
  end loop;

  -- One statement swaps two places.
  update pg_temp.results_probe set place = 3 - place where tournament_id = 1;

  if (
    select array_agg(pg_get_constraintdef(oid) order by conname)
    from pg_catalog.pg_constraint
    where conrelid = 'public.tournament_results'::regclass and contype = 'f'
  ) is distinct from array[
    'FOREIGN KEY (player_id) REFERENCES players(id)',
    'FOREIGN KEY (tournament_id) REFERENCES tournaments(id)'
  ] then
    raise exception 'Expected a result to keep its player and tournament from being deleted';
  end if;

  -- The seed has no results, and an empty answer looks the same as rows a policy hides.
  if not exists (
    select from pg_catalog.pg_policies
    where schemaname = 'public' and tablename = 'tournament_results'
      and cmd = 'SELECT' and qual = 'true'
      and roles @> array['anon', 'authenticated']::name[]
  ) then
    raise exception 'Expected a policy that lets anon and authenticated read every result';
  end if;
end $$;
`;

// Postgres' "insufficient privilege": the grants refuse the write, as opposed to
// any other error that would also pass a bare "an error happened" check.
const INSUFFICIENT_PRIVILEGE = '42501';

// An id no tournament or player has, so a write aimed at it changes nothing even
// if the grants regress.
const NO_ID = -1;

// Also proves the read grant: without it, this throws.
async function snapshot() {
  const { data, error } = await supabase
    .from('tournament_results')
    .select('*')
    .order('tournament_id')
    .order('player_id');
  if (error) throw error;
  return data;
}

describe('tournament results', () => {
  it('are readable by every visitor, allow one result per player and one player per place, and keep their player and tournament', () => {
    const dbUrl = localSupabaseDbUrl();

    expect(() =>
      execFileSync('npx', [
        '--no-install',
        'supabase',
        'db',
        'query',
        `--remote=${dbUrl}`,
        '--yes',
        exerciseConstraints,
      ]),
    ).not.toThrow();
  }, 30_000);

  it.each([
    [
      'an insert',
      () =>
        supabase.from('tournament_results').insert({
          tournament_id: NO_ID,
          player_id: NO_ID,
          place: 1,
          points: 800,
        }),
    ],
    [
      'an update',
      () =>
        supabase
          .from('tournament_results')
          .update({ points: 0 })
          .eq('tournament_id', NO_ID),
    ],
    [
      'a delete',
      () =>
        supabase.from('tournament_results').delete().eq('tournament_id', NO_ID),
    ],
  ])('refuse %s with the publishable key', async (_, write) => {
    const before = await snapshot();

    const { error } = await write();

    expect(error).toMatchObject({ code: INSUFFICIENT_PRIVILEGE });
    expect(await snapshot()).toEqual(before);
  });
});
