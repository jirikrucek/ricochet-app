-- One list of the countries the app supports, for every column that holds one: a
-- player's nationality now, a tournament's host country next. The Deployment Guide
-- says how to add one.
create type public.country_code as enum ('CZ', 'DE', 'HU', 'PL', 'NL', 'GB', 'FR');

-- A view keeps its column from changing type, so drop it and create it again below.
drop view public.player_nationalities;

-- The enum replaces the check. This rewrites the table under a lock, which takes
-- milliseconds at its size of about a hundred rows.
alter table public.players
  drop constraint players_nationality_known,
  alter column nationality type public.country_code
    using nationality::public.country_code;

-- What players_sorted returns. Its body selects the column as it is, so the
-- function itself stays as it was.
alter type public.player_sorted
  alter attribute nationality type public.country_code;

-- The same view, options and grants as before (20261103120000).
create view public.player_nationalities
with (security_invoker = true)
as
  select distinct nationality from public.players;

revoke all on public.player_nationalities from anon, authenticated;
grant select on public.player_nationalities to anon, authenticated;
