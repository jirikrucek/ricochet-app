-- Tournaments listed on the tournament overview. Public and read-only: every visitor
-- can select, nobody can write through the API (docs/standards/security-standard.md).
-- Rows are loaded by hand (production data) or by supabase/seed.sql (local, CI).
create table public.tournaments (
  id bigint generated always as identity primary key,
  name text not null,
  host_country public.country_code not null,
  start_date date not null,
  -- The last day, the same as start_date for a tournament of one day.
  end_date date not null,
  -- Where it takes place, and the link that opens that place on a map. For the
  -- tournament's detail page (#786), so the overview doesn't show them.
  venue_name text not null,
  venue_map_url text not null,
  created_at timestamptz not null default now(),

  constraint tournaments_name_not_blank check (btrim(name) <> ''),
  constraint tournaments_venue_name_not_blank check (btrim(venue_name) <> ''),
  constraint tournaments_dates_in_order check (end_date >= start_date),
  -- The app renders it as a link, so a stored value must never run script.
  constraint tournaments_venue_map_url_https check (venue_map_url like 'https://_%'),

  -- Natural key: keeps the hand-run production data script idempotent
  -- (insert ... on conflict) and stops the same tournament being loaded twice.
  constraint tournaments_natural_key unique (name, start_date)
);

alter table public.tournaments enable row level security;

-- Every row is public by design: a tournament is announced to everyone.
create policy "Tournaments are readable by every visitor"
  on public.tournaments
  for select
  to anon, authenticated
  using (true);

-- Supabase's default privileges grant the API roles every privilege on a new
-- table in `public`, so start from nothing and grant only the read.
revoke all on public.tournaments from anon, authenticated;
grant select on public.tournaments to anon, authenticated;

-- Every tournament with its position in each order the overview offers (ADR 0020).
-- The caller filters and pages with plain PostgREST operators and orders by one
-- position; descending reverses every key. The id makes both orders total, so a
-- tournament can't move between pages from one request to the next.
--
-- - name_position, ascending: name in the order of the UI language, then the newest.
-- - date_position, descending: the newest end date, then start date, then name A to Z.
--
-- A collation can't be a parameter, hence the dynamic SQL. Only the allowlisted names
-- below reach it, never the caller's text; an unknown language gets English. They are
-- the collations of players_sorted, one per UI language and not specific to players.
-- Security invoker: the tournaments RLS policy still applies. It returns a named type
-- because PostgREST can't filter or order the record that `returns table` produces.
create type public.tournament_sorted as (
  id bigint,
  name text,
  host_country public.country_code,
  start_date date,
  end_date date,
  name_position bigint,
  date_position bigint
);

create function public.tournaments_sorted(ui_language text)
returns setof public.tournament_sorted
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  name_collation text := case ui_language
    when 'cs' then 'player_name_cs'
    when 'de' then 'player_name_de'
    when 'pl' then 'player_name_pl'
    when 'nl' then 'player_name_nl'
    when 'hu' then 'player_name_hu'
    else 'player_name_en'
  end;
begin
  return query execute format(
    $query$
      select
        t.id,
        t.name,
        t.host_country,
        t.start_date,
        t.end_date,
        row_number() over (
          order by
            t.name collate public.%1$I,
            t.end_date desc,
            t.start_date desc,
            t.id
        ),
        row_number() over (
          order by
            t.end_date,
            t.start_date,
            t.name collate public.%1$I desc,
            t.id
        )
      from public.tournaments t
    $query$,
    name_collation
  );
end;
$$;

-- Functions are executable by PUBLIC by default, and Supabase's default privileges
-- add the API roles, so start from nothing as the table does.
revoke all on function public.tournaments_sorted(text) from public, anon, authenticated;
grant execute on function public.tournaments_sorted(text) to anon, authenticated;

-- The host countries some tournament has, which the country filter offers. Security
-- invoker: without it a view runs as its owner and would skip the tournaments RLS policy.
create view public.tournament_host_countries
with (security_invoker = true)
as
  select distinct host_country from public.tournaments;

revoke all on public.tournament_host_countries from anon, authenticated;
grant select on public.tournament_host_countries to anon, authenticated;
