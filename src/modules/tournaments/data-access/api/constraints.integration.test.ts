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
  create temporary table tournaments_constraint_probe
    (like public.tournaments including all) on commit drop;

  -- The same name on another date, and a tournament of one day, are both fine.
  insert into pg_temp.tournaments_constraint_probe
    (name, series_id, host_country, start_date, end_date, venue_name, venue_map_url)
    values
      ('Test Open', 1, 'CZ', '2026-01-10', '2026-01-11', 'Hall', 'https://maps.example.com/hall'),
      ('Test Open', 1, 'CZ', '2027-01-09', '2027-01-09', 'Hall', 'https://maps.example.com/hall');

  begin
    insert into pg_temp.tournaments_constraint_probe
      (name, series_id, host_country, start_date, end_date, venue_name, venue_map_url)
      values ('Other', 1, 'ZZ', '2026-02-01', '2026-02-02', 'Hall', 'https://maps.example.com');
    raise exception 'Expected the country_code enum to reject an unknown host country';
  exception when invalid_text_representation then
    null;
  end;

  for invalid in
    select * from (values
      (' ', date '2026-02-01', 'Hall', 'https://maps.example.com', 'tournaments_name_not_blank'),
      ('Other', date '2026-02-01', ' ', 'https://maps.example.com', 'tournaments_venue_name_not_blank'),
      ('Other', date '2026-02-03', 'Hall', 'https://maps.example.com', 'tournaments_dates_in_order'),
      ('Other', date '2026-02-01', 'Hall', 'http://maps.example.com', 'tournaments_venue_map_url_https'),
      ('Other', date '2026-02-01', 'Hall', 'javascript:alert(1)//https://', 'tournaments_venue_map_url_https')
    ) as cases(name, start_date, venue_name, venue_map_url, constraint_name)
  loop
    begin
      insert into pg_temp.tournaments_constraint_probe
        (name, series_id, host_country, start_date, end_date, venue_name, venue_map_url)
      values (invalid.name, 1, 'CZ', invalid.start_date, '2026-02-02',
        invalid.venue_name, invalid.venue_map_url);
      raise exception 'Expected % to reject the insert', invalid.constraint_name;
    exception when check_violation then
      get stacked diagnostics failed_constraint = constraint_name;
      if failed_constraint <> invalid.constraint_name then raise; end if;
    end;
  end loop;

  begin
    insert into pg_temp.tournaments_constraint_probe
      (name, series_id, host_country, start_date, end_date, venue_name, venue_map_url)
      values ('Test Open', 1, 'PL', '2026-01-10', '2026-01-12', 'Other', 'https://maps.example.com');
    raise exception 'Expected the natural key to reject the same name and start date';
  exception when unique_violation then
    null;
  end;
end $$;
`;

it('enforces a known host country, nonblank names, ordered dates, an https map link, and the natural key', () => {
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
