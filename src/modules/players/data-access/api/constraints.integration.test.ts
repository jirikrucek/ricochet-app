import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';
// eslint-disable-next-line no-restricted-imports -- tests/support is outside the src/ alias.
import { localSupabaseDbUrl } from '../../../../../tests/support/localSupabaseEnv';

// LIKE copies the live constraints and indexes. Inserts go only into a
// connection-local table, so even a regression cannot change the shared seed.
const exerciseConstraints = `
do $$
declare
  invalid record;
  failed_constraint text;
begin
  create temporary table players_constraint_probe
    (like public.players including all) on commit drop;

  begin
    insert into pg_temp.players_constraint_probe
      (first_name, surname, nationality, sex)
      values ('Test', 'Player', 'ZZ', 'female');
    raise exception 'Expected the country_code enum to reject an unknown nationality';
  exception when invalid_text_representation then
    null;
  end;

  for invalid in
    select * from (values
      (' ', 'Player', null, null, 'CZ', 'players_first_name_not_blank'),
      ('Test', ' ', null, null, 'CZ', 'players_surname_not_blank'),
      ('Test', 'Player', ' ', null, 'CZ', 'players_surname_prefix_not_blank'),
      ('Test', 'Player', null, ' ', 'CZ', 'players_surname_suffix_not_blank')
    ) as cases(first_name, surname, surname_prefix, surname_suffix, nationality, constraint_name)
  loop
    begin
      insert into pg_temp.players_constraint_probe
        (first_name, surname, surname_prefix, surname_suffix, nationality, sex)
      values (invalid.first_name, invalid.surname, invalid.surname_prefix,
        invalid.surname_suffix, invalid.nationality::public.country_code, 'female');
      raise exception 'Expected % to reject the insert', invalid.constraint_name;
    exception when check_violation then
      get stacked diagnostics failed_constraint = constraint_name;
      if failed_constraint <> invalid.constraint_name then raise; end if;
    end;
  end loop;

  insert into pg_temp.players_constraint_probe
    (first_name, surname, surname_prefix, surname_suffix, nationality, sex)
    values
      ('Test', 'Player', null, null, 'CZ', 'female'),
      ('Other', 'Player', null, null, 'CZ', 'female'),
      ('Test', 'Other', null, null, 'CZ', 'female'),
      ('Test', 'Player', 'de', null, 'CZ', 'female'),
      ('Test', 'Player', null, 'jr.', 'CZ', 'female'),
      ('Test', 'Player', null, null, 'GB', 'female'),
      ('Test', 'Player', null, null, 'FR', 'female');
  begin
    insert into pg_temp.players_constraint_probe
      (first_name, surname, nationality, sex)
      values ('Test', 'Player', 'CZ', 'male');
    raise exception 'Expected the natural key to reject the duplicate with null prefix and suffix';
  exception when unique_violation then
    get stacked diagnostics failed_constraint = constraint_name;
    if not exists (
      select from pg_constraint where conrelid = 'pg_temp.players_constraint_probe'::regclass
        and contype = 'u' and conname = failed_constraint
    ) then raise; end if;
  end;
end $$;
`;

it('enforces nationality, nonblank names, and the natural key', () => {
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
