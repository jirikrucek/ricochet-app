-- The place and points of each player in each tournament they took part in. A player
-- who didn't attend has no row. Public and read-only: every visitor can select, nobody
-- can write through the API (docs/standards/security-standard.md). Rows are loaded by
-- hand (production data).
create table public.tournament_results (
  tournament_id bigint not null references public.tournaments (id),
  player_id bigint not null references public.players (id),
  place smallint not null,
  -- As published in the ranking list, not calculated from the place.
  points smallint not null,
  created_at timestamptz not null default now(),

  -- One result per player and tournament. Also keeps the hand-run production data
  -- script idempotent (insert ... on conflict).
  primary key (tournament_id, player_id),
  -- Ricochet has no ties. Checked at the end of a statement, so that one statement can
  -- correct two swapped places.
  constraint tournament_results_place_unique
    unique (tournament_id, place) deferrable initially immediate,
  constraint tournament_results_place_positive check (place >= 1),
  constraint tournament_results_points_not_negative check (points >= 0)
);

-- For one player's results; the primary key covers one tournament's.
create index tournament_results_player_id_idx
  on public.tournament_results (player_id);

alter table public.tournament_results enable row level security;

-- Every row is public by design: the ranking list is published.
create policy "Tournament results are readable by every visitor"
  on public.tournament_results
  for select
  to anon, authenticated
  using (true);

-- Supabase's default privileges grant the API roles every privilege on a new
-- table in `public`, so start from nothing and grant only the read.
revoke all on public.tournament_results from anon, authenticated;
grant select on public.tournament_results to anon, authenticated;
