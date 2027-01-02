-- The series a tournament belongs to, such as Czech Open, whatever each of its
-- tournaments is called. The player ranking counts the two latest of a series. Rows are
-- loaded by hand with the tournaments (production data) or by supabase/seed.sql.
create table public.tournament_series (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now(),

  constraint tournament_series_name_not_blank check (btrim(name) <> ''),
  -- Keeps the hand-run production data script idempotent (insert ... on conflict).
  constraint tournament_series_name_unique unique (name)
);

-- No policy and no grant: no page shows a series, and the ranking needs only
-- tournaments.series_id, so the API roles read nothing here.
alter table public.tournament_series enable row level security;
revoke all on public.tournament_series from anon, authenticated;

-- Until now a series was only recognizable by its tournaments' equal names.
insert into public.tournament_series (name)
select distinct name from public.tournaments;

alter table public.tournaments
  add column series_id bigint references public.tournament_series (id);

update public.tournaments
set series_id = tournament_series.id
from public.tournament_series
where tournament_series.name = tournaments.name;

-- A tournament without a series would silently count on its own.
alter table public.tournaments
  alter column series_id set not null;

create index tournaments_series_id_idx on public.tournaments (series_id);
