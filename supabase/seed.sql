-- Seed data for local runs and CI (docs/standards/testing-standard.md): 100 fictional
-- players, then 30 fictional tournaments and the results of some of them.
-- Never put production data here. E2E expectations depend on these rows, and
-- src/modules/players/data-access/api/seed.integration.test.ts checks the agreed facts:
-- 100 players, 40 female, 24 CZ, 4 HU, no female GB, all seven nationalities,
-- surname prefixes (de Vries files under V), a jr./sr. pair with the same name,
-- Horák/Chládek (Czech sorts "Ch" after "H"), Macbeth/MacDonald (case), and
-- shared surnames (Szabó, Kovář).
-- 100 rows give 4 pages at the fixed page size of 25.

insert into public.players (first_name, surname_prefix, surname, surname_suffix, nationality, sex)
values
  ('Jana', null, 'Nováková', null, 'CZ', 'female'),
  ('Eva', null, 'Svobodová', null, 'CZ', 'female'),
  ('Lucie', null, 'Dvořáková', null, 'CZ', 'female'),
  ('Kateřina', null, 'Černá', null, 'CZ', 'female'),
  ('Tereza', null, 'Procházková', null, 'CZ', 'female'),
  ('Markéta', null, 'Veselá', null, 'CZ', 'female'),
  ('Lenka', null, 'Marková', null, 'CZ', 'female'),
  ('Petra', null, 'Horáková', null, 'CZ', 'female'),
  ('Veronika', null, 'Pokorná', null, 'CZ', 'female'),
  ('Hana', null, 'Králová', null, 'CZ', 'female'),
  ('Jan', null, 'Novák', null, 'CZ', 'male'),
  ('Tomáš', null, 'Kovář', null, 'CZ', 'male'),
  ('Tomáš', null, 'Kovář', 'jr.', 'CZ', 'male'),
  ('Tomáš', null, 'Kovář', 'sr.', 'CZ', 'male'),
  ('Petr', null, 'Horák', null, 'CZ', 'male'),
  ('Martin', null, 'Chládek', null, 'CZ', 'male'),
  ('Jakub', null, 'Dvořák', null, 'CZ', 'male'),
  ('Ondřej', null, 'Černý', null, 'CZ', 'male'),
  ('Lukáš', null, 'Procházka', null, 'CZ', 'male'),
  ('David', null, 'Kučera', null, 'CZ', 'male'),
  ('Michal', null, 'Veselý', null, 'CZ', 'male'),
  ('Pavel', null, 'Zeman', null, 'CZ', 'male'),
  ('Jiří', null, 'Marek', null, 'CZ', 'male'),
  ('Filip', null, 'Pospíšil', null, 'CZ', 'male'),
  ('Anna', null, 'Szabó', null, 'HU', 'female'),
  ('Petra', null, 'Szabó', null, 'HU', 'female'),
  ('László', null, 'Nagy', null, 'HU', 'male'),
  ('Gábor', null, 'Kiss', null, 'HU', 'male'),
  ('Lena', null, 'Schmidt', null, 'DE', 'female'),
  ('Mia', null, 'Fischer', null, 'DE', 'female'),
  ('Hannah', null, 'Weber', null, 'DE', 'female'),
  ('Laura', null, 'Becker', null, 'DE', 'female'),
  ('Sophie', null, 'Hoffmann', null, 'DE', 'female'),
  ('Julia', null, 'Schulz', null, 'DE', 'female'),
  ('Lea', null, 'Koch', null, 'DE', 'female'),
  ('Emma', null, 'Richter', null, 'DE', 'female'),
  ('Clara', null, 'Wolf', null, 'DE', 'female'),
  ('Marie', null, 'Schröder', null, 'DE', 'female'),
  ('Lukas', null, 'Wagner', null, 'DE', 'male'),
  ('Jonas', null, 'Neumann', null, 'DE', 'male'),
  ('Felix', null, 'Schwarz', null, 'DE', 'male'),
  ('Paul', null, 'Zimmermann', null, 'DE', 'male'),
  ('Leon', null, 'Braun', null, 'DE', 'male'),
  ('Max', null, 'Krüger', null, 'DE', 'male'),
  ('Elias', null, 'Hartmann', null, 'DE', 'male'),
  ('Noah', null, 'Lange', null, 'DE', 'male'),
  ('Ben', null, 'Werner', null, 'DE', 'male'),
  ('Finn', null, 'Krause', null, 'DE', 'male'),
  ('Anna', null, 'Nowak', null, 'PL', 'female'),
  ('Zofia', null, 'Kowalska', null, 'PL', 'female'),
  ('Maja', null, 'Wiśniewska', null, 'PL', 'female'),
  ('Julia', null, 'Wójcik', null, 'PL', 'female'),
  ('Alicja', null, 'Kowalczyk', null, 'PL', 'female'),
  ('Natalia', null, 'Kamińska', null, 'PL', 'female'),
  ('Oliwia', null, 'Lewandowska', null, 'PL', 'female'),
  ('Wiktoria', null, 'Zielińska', null, 'PL', 'female'),
  ('Amelia', null, 'Szymańska', null, 'PL', 'female'),
  ('Zuzanna', null, 'Dąbrowska', null, 'PL', 'female'),
  ('Jakub', null, 'Kozłowski', null, 'PL', 'male'),
  ('Kacper', null, 'Jankowski', null, 'PL', 'male'),
  ('Szymon', null, 'Mazur', null, 'PL', 'male'),
  ('Filip', null, 'Kwiatkowski', null, 'PL', 'male'),
  ('Antoni', null, 'Krawczyk', null, 'PL', 'male'),
  ('Jan', null, 'Piotrowski', null, 'PL', 'male'),
  ('Mikołaj', null, 'Grabowski', null, 'PL', 'male'),
  ('Wojciech', null, 'Pawłowski', null, 'PL', 'male'),
  ('Aleksander', null, 'Michalski', null, 'PL', 'male'),
  ('Franciszek', null, 'Król', null, 'PL', 'male'),
  ('Anna', null, 'Bakker', null, 'NL', 'female'),
  ('Sanne', 'ter', 'Horst', null, 'NL', 'female'),
  ('Emma', null, 'Visser', null, 'NL', 'female'),
  ('Lotte', null, 'Smit', null, 'NL', 'female'),
  ('Fleur', null, 'Meijer', null, 'NL', 'female'),
  ('Iris', 'de', 'Boer', null, 'NL', 'female'),
  ('Noor', null, 'Mulder', null, 'NL', 'female'),
  ('Sophie', null, 'Bos', null, 'NL', 'female'),
  ('Pieter', 'de', 'Vries', null, 'NL', 'male'),
  ('Daan', 'van', 'Dijk', null, 'NL', 'male'),
  ('Bram', null, 'Jansen', null, 'NL', 'male'),
  ('Lars', 'de', 'Graaf', null, 'NL', 'male'),
  ('Thijs', 'van den', 'Berg', null, 'NL', 'male'),
  ('Ruben', null, 'Dekker', null, 'NL', 'male'),
  ('Sem', null, 'Vermeulen', null, 'NL', 'male'),
  ('Jesse', null, 'Peters', null, 'NL', 'male'),
  ('Callum', null, 'MacDonald', null, 'GB', 'male'),
  ('Ewan', null, 'Macbeth', null, 'GB', 'male'),
  ('Oliver', null, 'Smith', null, 'GB', 'male'),
  ('Harry', null, 'Jones', null, 'GB', 'male'),
  ('George', null, 'Taylor', null, 'GB', 'male'),
  ('Jack', null, 'Brown', null, 'GB', 'male'),
  ('Charlie', null, 'Williams', null, 'GB', 'male'),
  ('Thomas', null, 'Wilson', null, 'GB', 'male'),
  ('James', null, 'Evans', null, 'GB', 'male'),
  ('William', null, 'Thomas', null, 'GB', 'male'),
  ('Henry', null, 'Roberts', null, 'GB', 'male'),
  ('Alfie', null, 'Walker', null, 'GB', 'male'),
  ('Oscar', null, 'Wright', null, 'GB', 'male'),
  ('Arthur', null, 'Hughes', null, 'GB', 'male'),
  ('Freddie', null, 'Hall', null, 'GB', 'male'),
  ('Hugo', null, 'Moreau', null, 'FR', 'male');

-- 30 fictional tournaments, so 2 pages at the page size of 25, listed here by name,
-- so no expected order comes from the order they are inserted in.
-- src/modules/tournaments/data-access/api/seed.integration.test.ts checks the agreed
-- facts: 3 in HU, none in FR, names that took place twice (Amber Open), tournaments
-- that end on the same day (Birch Cup, Maple Cup, Granite Open), one of a single day
-- (Aspen Open), one that runs into the next month (Harbour Cup), and Chrpa Open/Hvozd
-- Cup (Czech sorts "Ch" after "H").
with new_tournaments (name, host_country, start_date, end_date, venue_name, venue_map_url) as (
  values
    ('Alder Open', 'NL', '2025-04-12', '2025-04-13', 'Alder Sports Hall', 'https://maps.example.com/alder-sports-hall'),
    ('Alder Open', 'NL', '2026-04-11', '2026-04-12', 'Alder Sports Hall', 'https://maps.example.com/alder-sports-hall'),
    ('Amber Open', 'PL', '2025-09-13', '2025-09-14', 'Amber Sports Hall', 'https://maps.example.com/amber-sports-hall'),
    ('Amber Open', 'PL', '2026-09-12', '2026-09-13', 'Amber Sports Hall', 'https://maps.example.com/amber-sports-hall'),
    ('Aspen Open', 'PL', '2025-12-07', '2025-12-07', 'Aspen Sports Hall', 'https://maps.example.com/aspen-sports-hall'),
    ('Basalt Cup', 'CZ', '2025-01-18', '2025-01-19', 'Basalt Sports Hall', 'https://maps.example.com/basalt-sports-hall'),
    ('Basalt Cup', 'CZ', '2026-01-17', '2026-01-18', 'Basalt Sports Hall', 'https://maps.example.com/basalt-sports-hall'),
    ('Birch Cup', 'DE', '2025-05-10', '2025-05-11', 'Birch Sports Hall', 'https://maps.example.com/birch-sports-hall'),
    ('Birch Cup', 'DE', '2026-05-09', '2026-05-10', 'Birch Sports Hall', 'https://maps.example.com/birch-sports-hall'),
    ('Chrpa Open', 'CZ', '2026-06-06', '2026-06-07', 'Chrpa Sports Hall', 'https://maps.example.com/chrpa-sports-hall'),
    ('Copper Open', 'DE', '2025-02-15', '2025-02-16', 'Copper Sports Hall', 'https://maps.example.com/copper-sports-hall'),
    ('Copper Open', 'DE', '2026-02-21', '2026-02-22', 'Copper Sports Hall', 'https://maps.example.com/copper-sports-hall'),
    ('Granite Open', 'PL', '2026-05-08', '2026-05-10', 'Granite Sports Hall', 'https://maps.example.com/granite-sports-hall'),
    ('Harbour Cup', 'GB', '2026-01-31', '2026-02-01', 'Harbour Sports Hall', 'https://maps.example.com/harbour-sports-hall'),
    ('Hazel Cup', 'HU', '2026-07-04', '2026-07-05', 'Hazel Sports Hall', 'https://maps.example.com/hazel-sports-hall'),
    ('Hvozd Cup', 'CZ', '2026-05-23', '2026-05-24', 'Hvozd Sports Hall', 'https://maps.example.com/hvozd-sports-hall'),
    ('Juniper Cup', 'NL', '2026-10-24', '2026-10-25', 'Juniper Sports Hall', 'https://maps.example.com/juniper-sports-hall'),
    ('Larch Open', 'CZ', '2025-11-22', '2025-11-23', 'Larch Sports Hall', 'https://maps.example.com/larch-sports-hall'),
    ('Larch Open', 'CZ', '2026-11-21', '2026-11-22', 'Larch Sports Hall', 'https://maps.example.com/larch-sports-hall'),
    ('Linden Cup', 'CZ', '2025-09-27', '2025-09-28', 'Linden Sports Hall', 'https://maps.example.com/linden-sports-hall'),
    ('Linden Cup', 'CZ', '2026-09-26', '2026-09-27', 'Linden Sports Hall', 'https://maps.example.com/linden-sports-hall'),
    ('Maple Cup', 'GB', '2026-05-09', '2026-05-10', 'Maple Sports Hall', 'https://maps.example.com/maple-sports-hall'),
    ('Poplar Open', 'NL', '2025-06-21', '2025-06-22', 'Poplar Sports Hall', 'https://maps.example.com/poplar-sports-hall'),
    ('Poplar Open', 'NL', '2026-06-20', '2026-06-21', 'Poplar Sports Hall', 'https://maps.example.com/poplar-sports-hall'),
    ('Quartz Cup', 'HU', '2025-03-29', '2025-03-30', 'Quartz Sports Hall', 'https://maps.example.com/quartz-sports-hall'),
    ('Quartz Cup', 'HU', '2026-03-28', '2026-03-29', 'Quartz Sports Hall', 'https://maps.example.com/quartz-sports-hall'),
    ('Willow Open', 'GB', '2024-08-31', '2024-09-01', 'Willow Sports Hall', 'https://maps.example.com/willow-sports-hall'),
    ('Willow Open', 'GB', '2025-08-30', '2025-08-31', 'Willow Sports Hall', 'https://maps.example.com/willow-sports-hall'),
    ('Willow Ricochet Open', 'GB', '2026-08-29', '2026-08-30', 'Willow Sports Hall', 'https://maps.example.com/willow-sports-hall'),
    ('Willow Open', 'GB', '2026-10-10', '2026-10-11', 'Willow Sports Hall', 'https://maps.example.com/willow-sports-hall')
),
-- Tournaments of the same name belong to one series. Willow Ricochet Open belongs to the
-- series of Willow Open.
new_series as (
  insert into public.tournament_series (name)
  select distinct replace(name, 'Willow Ricochet Open', 'Willow Open') from new_tournaments
  returning id, name
)
insert into public.tournaments
  (name, series_id, host_country, start_date, end_date, venue_name, venue_map_url)
select
  new_tournaments.name,
  new_series.id,
  new_tournaments.host_country::public.country_code,
  new_tournaments.start_date::date,
  new_tournaments.end_date::date,
  new_tournaments.venue_name,
  new_tournaments.venue_map_url
from new_tournaments
join new_series
  on new_series.name = replace(new_tournaments.name, 'Willow Ricochet Open', 'Willow Open');

-- Made-up results of both editions of Amber Open and of the Willow Open series, whose
-- latest tournament has none. Listed out of order, so no expected order comes from the
-- order they are inserted in. Every other tournament has none. The player ranking they
-- give is in src/modules/players/data-access/api/playerRanking.integration.test.ts.
-- src/modules/tournaments/data-access/api/seed.integration.test.ts checks them, which
-- also catches a row dropped here because its tournament or player doesn't exist.
insert into public.tournament_results (tournament_id, player_id, place, points)
select tournaments.id, players.id, results.place, results.points
from (values
  ('Amber Open', date '2026-09-12', 'Tomáš', 'Kovář', 'jr.', 3, 65),
  ('Amber Open', date '2026-09-12', 'Lukas', 'Wagner', null, 5, 40),
  ('Amber Open', date '2026-09-12', 'Pieter', 'Vries', null, 1, 100),
  ('Amber Open', date '2026-09-12', 'Anna', 'Szabó', null, 4, 50),
  ('Amber Open', date '2026-09-12', 'Jana', 'Nováková', null, 2, 80),
  ('Amber Open', date '2025-09-13', 'Hugo', 'Moreau', null, 2, 80),
  ('Amber Open', date '2025-09-13', 'Jana', 'Nováková', null, 1, 100),
  ('Willow Open', date '2024-08-31', 'Anna', 'Bakker', null, 2, 80),
  ('Willow Open', date '2024-08-31', 'Petra', 'Szabó', null, 3, 65),
  ('Willow Open', date '2024-08-31', 'Jan', 'Novák', null, 1, 100),
  ('Willow Open', date '2025-08-30', 'Jan', 'Novák', null, 2, 25),
  ('Willow Open', date '2025-08-30', 'Anna', 'Bakker', null, 1, 30),
  ('Willow Ricochet Open', date '2026-08-29', 'Jan', 'Novák', null, 2, 20),
  ('Willow Ricochet Open', date '2026-08-29', 'Arthur', 'Hughes', null, 1, 80)
) as results (tournament_name, start_date, first_name, surname, surname_suffix, place, points)
join public.tournaments
  on tournaments.name = results.tournament_name
  and tournaments.start_date = results.start_date
join public.players
  on players.first_name = results.first_name
  and players.surname = results.surname
  and players.surname_suffix is not distinct from results.surname_suffix;
