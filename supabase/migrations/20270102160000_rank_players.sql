-- The player ranking: each player's points, and the rank they give. Both come from the
-- results at every request, so a new result or the passing of a day needs no job to
-- bring them up to date.
alter type public.player_sorted
  add attribute rank bigint,
  add attribute points bigint;

-- A new parameter makes a new function. The old one must go: a request with ui_language
-- alone would match both, and PostgREST refuses to choose.
drop function public.players_sorted(text);

-- Every player with their points, their rank and their position by surname in the order
-- of the UI language (ADR 0020). The caller filters, orders and pages with plain
-- PostgREST operators. The ranking covers all players, so a filter never changes it.
--
-- - points: the sum of the player's results in the tournaments that count. A tournament
--   counts when it started before ranking_date, at most three years before it, and is one
--   of the two latest of its series that had started and have results.
-- - rank: 1 for the most points. Equal points share a rank, and the next one skips as
--   many. Null without a result in a tournament that counts.
-- - sort_position: surname, first name, then suffix. The id makes the order total, so a
--   player can't move between pages from one request to the next.
--
-- ranking_date is today (UTC) unless the caller names another day, as the tests do.
--
-- A collation can't be a parameter, hence the dynamic SQL. Only the allowlisted names
-- below reach it, never the caller's text; an unknown language gets English. Security
-- invoker: the RLS policies of the tables it reads still apply.
create function public.players_sorted(
  ui_language text,
  ranking_date date default (now() at time zone 'utc')::date
)
returns setof public.player_sorted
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
      with started_tournaments as (
        select
          t.id,
          t.start_date,
          row_number() over (
            partition by t.series_id
            order by t.start_date desc, t.id desc
          ) as recency
        from public.tournaments t
        where t.start_date < $1
          and exists (
            select from public.tournament_results r where r.tournament_id = t.id
          )
      ),
      ranking as (
        select
          r.player_id,
          sum(r.points) as points,
          rank() over (order by sum(r.points) desc) as rank
        from public.tournament_results r
        join started_tournaments t on t.id = r.tournament_id
        where t.recency <= 2
          and t.start_date >= $1 - interval '3 years'
        group by r.player_id
      )
      select
        p.id,
        p.first_name,
        p.surname_prefix,
        p.surname,
        p.surname_suffix,
        p.nationality,
        p.sex,
        row_number() over (
          order by
            p.surname collate public.%1$I,
            p.first_name collate public.%1$I,
            p.surname_suffix collate public.%1$I nulls first,
            p.id
        ),
        ranking.rank,
        coalesce(ranking.points, 0)
      from public.players p
      left join ranking on ranking.player_id = p.id
    $query$,
    name_collation
  )
  using ranking_date;
end;
$$;

-- Functions are executable by PUBLIC by default, and Supabase's default privileges
-- add the API roles, so start from nothing as the players table does.
revoke all on function public.players_sorted(text, date) from public, anon, authenticated;
grant execute on function public.players_sorted(text, date) to anon, authenticated;
