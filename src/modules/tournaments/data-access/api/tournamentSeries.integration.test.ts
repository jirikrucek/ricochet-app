import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
// eslint-disable-next-line no-restricted-imports -- tests/support is outside the src/ alias.
import { localSupabaseDbUrl } from '../../../../../tests/support/localSupabaseEnv';

import { supabase } from '@/db/supabaseClient';

// Every insert is one the database must refuse, and an accepted one raises an
// exception that rolls it back, so the shared seed never changes.
const exerciseConstraints = `
do $$
begin
  begin
    insert into public.tournaments
      (name, host_country, start_date, end_date, venue_name, venue_map_url)
      values ('Test Open', 'CZ', '2026-01-10', '2026-01-11', 'Hall', 'https://maps.example.com/hall');
    raise exception 'Expected a tournament without a series to be refused';
  exception when not_null_violation then
    null;
  end;

  begin
    insert into public.tournaments
      (name, series_id, host_country, start_date, end_date, venue_name, venue_map_url)
      values ('Test Open', -1, 'CZ', '2026-01-10', '2026-01-11', 'Hall', 'https://maps.example.com/hall');
    raise exception 'Expected a series that does not exist to be refused';
  exception when foreign_key_violation then
    null;
  end;

  begin
    insert into public.tournament_series (name) values (' ');
    raise exception 'Expected a blank series name to be refused';
  exception when check_violation then
    null;
  end;

  begin
    insert into public.tournament_series (name) values ('Amber Open');
    raise exception 'Expected a second series of the same name to be refused';
  exception when unique_violation then
    null;
  end;
end $$;
`;

// Postgres' "insufficient privilege": the grants refuse the request, as opposed to
// any other error that would also pass a bare "an error happened" check.
const INSUFFICIENT_PRIVILEGE = '42501';

describe('tournament series', () => {
  it('are required, known, named, and unique by name', () => {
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

  // No page shows a series, so the browser's key reaches nothing of the table.
  // The writes would change nothing even if the grants regressed.
  it.each([
    ['a read', () => supabase.from('tournament_series').select('id')],
    [
      'an insert',
      () => supabase.from('tournament_series').insert({ name: ' ' }),
    ],
    [
      'an update',
      () =>
        supabase
          .from('tournament_series')
          .update({ name: 'Changed' })
          .eq('id', -1),
    ],
    [
      'a delete',
      () => supabase.from('tournament_series').delete().eq('id', -1),
    ],
  ])('refuse %s with the publishable key', async (_, request) => {
    const { error } = await request();

    expect(error).toMatchObject({ code: INSUFFICIENT_PRIVILEGE });
  });
});
