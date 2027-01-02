import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
// eslint-disable-next-line no-restricted-imports -- tests/support is outside the src/ alias.
import { localSupabaseDbUrl } from '../../../../../tests/support/localSupabaseEnv';

import { supabase } from '@/db/supabaseClient';

// A copy made with LIKE has no foreign keys, so this writes to the real table. The
// inner block always ends in an exception, which undoes every write in it, and any
// other error aborts the whole statement: the shared seed never changes.
const exerciseTable = `
do $$
declare
  tournament bigint := (select min(id) from public.tournaments);
  winner bigint := (select min(id) from public.players);
  runner_up bigint := (select max(id) from public.players);
  other_player bigint := (select min(id) + 1 from public.players);
  api_role text;
  invalid record;
  failed_constraint text;
begin
  insert into public.tournament_results (tournament_id, player_id, place, points)
    values (tournament, winner, 1, 800), (tournament, runner_up, 2, 400);

  foreach api_role in array array['anon', 'authenticated'] loop
    perform set_config('role', api_role, true);
    if (select count(*) from public.tournament_results) <> 2 then
      raise exception 'Expected % to read both results', api_role;
    end if;
    perform set_config('role', 'none', true);
  end loop;

  for invalid in
    select * from (values
      (winner, 3, 300, 'tournament_results_pkey'),
      (other_player, 1, 800, 'tournament_results_place_unique'),
      (other_player, 0, 800, 'tournament_results_place_positive'),
      (other_player, 3, -1, 'tournament_results_points_not_negative')
    ) as cases(player_id, place, points, constraint_name)
  loop
    begin
      insert into public.tournament_results (tournament_id, player_id, place, points)
        values (tournament, invalid.player_id, invalid.place, invalid.points);
      raise exception 'Expected % to reject the insert', invalid.constraint_name;
    exception when unique_violation or check_violation then
      get stacked diagnostics failed_constraint = constraint_name;
      if failed_constraint <> invalid.constraint_name then raise; end if;
    end;
  end loop;

  update public.tournament_results
    set place = 3 - place, points = 1200 - points
    where tournament_id = tournament;
  if (select place from public.tournament_results where player_id = winner) <> 2 then
    raise exception 'Expected one statement to swap two places';
  end if;

  begin
    delete from public.players where id = winner;
    raise exception 'Expected the result to keep its player from being deleted';
  exception when foreign_key_violation then
    null;
  end;

  begin
    delete from public.tournaments where id = tournament;
    raise exception 'Expected the result to keep its tournament from being deleted';
  exception when foreign_key_violation then
    null;
  end;

  raise exception using errcode = 'RB000', message = 'Undo the writes of this test';
exception when sqlstate 'RB000' then
  null;
end $$;
`;

// Postgres' "insufficient privilege": the grants refuse the write, as opposed to
// any other error that would also pass a bare "an error happened" check.
const INSUFFICIENT_PRIVILEGE = '42501';

// An id no tournament or player has, so a write aimed at it changes nothing even
// if the grants regress.
const NO_ID = -1;

async function snapshot() {
  const { data, error } = await supabase.from('tournament_results').select('*');
  if (error) throw error;
  return data;
}

describe('tournament results', () => {
  it('are readable, allow one result per player and one player per place, and keep their player and tournament', async () => {
    const dbUrl = localSupabaseDbUrl();
    const before = await snapshot();

    expect(() =>
      execFileSync('npx', [
        '--no-install',
        'supabase',
        'db',
        'query',
        `--remote=${dbUrl}`,
        '--yes',
        exerciseTable,
      ]),
    ).not.toThrow();
    expect(await snapshot()).toEqual(before);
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
