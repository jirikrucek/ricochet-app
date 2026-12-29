-- Adds France to the nationalities a player may have.
alter table public.players
  drop constraint players_nationality_known,
  add constraint players_nationality_known
    check (nationality in ('CZ', 'DE', 'HU', 'PL', 'NL', 'GB', 'FR'));
