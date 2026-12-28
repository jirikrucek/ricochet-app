-- Empties a Supabase database of what a backup holds, so the backup's files can
-- be restored into it. Used by `npm run supabase:restore` and by the restore by
-- hand (docs/guides/backup-guide.md). Run it with psql inside a transaction that
-- restores the files too, never alone.
--
-- With the psql variable `list_only` set, it changes nothing and prints a JSON
-- array of the statements it would run: an empty array means an empty database.

-- The CLI's login role is a member of postgres. RESET ALL doesn't undo this.
set role postgres;
set statement_timeout = 0;
set client_min_messages = warning;

create temporary view content_to_replace as
with app_schemas as (
  -- Every schema that `supabase db dump` doesn't leave out of schema.sql.
  select oid, nspname
  from pg_namespace
  where nspname !~ '^(pg_.*|information_schema|_analytics|_realtime|_supavisor|auth|etl|extensions|pgbouncer|realtime|storage|supabase_functions|supabase_migrations|cron|dbdev|graphql|graphql_public|net|pgmq|pgmq_public|pgsodium|pgsodium_masks|pgtle|repack|tiger|tiger_data|_?timescaledb_.*|topology|vault)$'
    and not exists (
      select from pg_depend
      where classid = 'pg_namespace'::regclass and objid = pg_namespace.oid and deptype = 'e'
    )
)
select format('drop schema if exists %I cascade', nspname) as statement
from app_schemas
where nspname <> 'public'
union all
-- What `public` holds, but not `public` itself: dropping it would also drop the
-- privileges that Supabase's own roles set on it. An extension and its objects
-- stay ('e'), and what is part of another object falls with it ('i').
select format(
  'drop %s if exists %s cascade',
  replace(object.type, 'statistics object', 'statistics'),
  object.identity
)
from pg_depend d
cross join lateral pg_identify_object(d.classid, d.objid, 0) object
where d.refclassid = 'pg_namespace'::regclass
  and d.refobjid = 'public'::regnamespace
  and d.deptype = 'n'
  and object.schema = 'public'
  and not exists (
    select from pg_depend e
    where e.classid = d.classid and e.objid = d.objid and e.deptype in ('e', 'i')
  )
union all
-- The rows of the tables Supabase manages. postgres doesn't own these tables,
-- but may delete from each one that data.sql covers.
select format('delete from %I.%I', n.nspname, c.relname)
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p')
  and (
    n.nspname = 'supabase_migrations'
    -- Supabase's own migration records, which data.sql leaves out.
    or n.nspname in ('auth', 'storage', 'supabase_functions')
      and c.relname not in ('schema_migrations', 'migrations')
  )
  and has_table_privilege(c.oid, 'select')
  and has_table_privilege(c.oid, 'delete')
  and query_to_xml(
    format('select from %I.%I limit 1', n.nspname, c.relname), true, false, ''
  )::text like '%<row%';

\if :{?list_only}

select coalesce(json_agg(statement), '[]') from content_to_replace;

\else

-- Switches off the triggers and foreign keys that would stop or repeat a delete.
set session_replication_role = replica;
select statement from content_to_replace
\gexec
drop schema if exists supabase_migrations cascade;

-- Supabase's default privileges give the API roles every right on a new table.
-- schema.sql grants what each table had but revokes nothing, so without this
-- every visitor could write to a restored table. schema.sql ends by setting the
-- default privileges again.
select format(
  'alter default privileges for role postgres in schema public revoke all on %s from %s',
  case d.defaclobjtype
    when 'r' then 'tables'
    when 'S' then 'sequences'
    when 'f' then 'functions'
    when 'T' then 'types'
  end,
  case a.grantee when 0 then 'public' else a.grantee::regrole::text end
)
from pg_default_acl d
cross join lateral aclexplode(d.defaclacl) a
where d.defaclrole = 'postgres'::regrole
  and d.defaclnamespace = 'public'::regnamespace
group by d.defaclobjtype, a.grantee
\gexec

\endif

drop view content_to_replace;
reset all;
