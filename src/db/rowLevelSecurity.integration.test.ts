import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
// eslint-disable-next-line no-restricted-imports -- `@/` maps to src/ only, and tests/support/ sits outside it
import { localSupabaseDbUrl } from '../../tests/support/localSupabaseEnv';

// PostgreSQL grants and row-level security constrain the browser's publishable
// key (docs/standards/security-standard.md). The key can't read the catalog,
// so this asks the local database through the Supabase CLI. The target is the
// `DB_URL` that `localSupabaseDbUrl` reads from `supabase status` and checks
// for a local host, passed as `--remote=<url>` (ADR 0011). Never pass a bare
// `--remote`: it targets the linked, hosted project.
const tablesSql = `
  select c.relname as table_name, c.relrowsecurity as rls_enabled
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p')
  order by c.relname`;

// A view runs as its owner unless it says otherwise, which would skip the RLS
// policies of the tables it reads.
const viewsSql = `
  select c.relname as view_name,
    coalesce('security_invoker=true' = any (c.reloptions), false) as security_invoker
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'v'
  order by c.relname`;

// A function runs as its owner when it is `security definer`, which skips RLS,
// and a mutable `search_path` lets a caller shadow the objects it names.
// `has_function_privilege('public', ...)` reports whether PUBLIC can execute
// it, which Postgres grants by default to every new function.
const functionsSql = `
  select p.oid::regprocedure::text as function_name,
    p.prosecdef as security_definer,
    coalesce('search_path=""' = any (p.proconfig), false) as empty_search_path,
    has_function_privilege('public', p.oid, 'EXECUTE') as public_can_execute
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
  order by 1`;

// Supabase grants `anon` and `authenticated` every privilege on a new table,
// view or foreign table in `public`; a migration revokes them, so the
// browser's roles can never write whatever a policy says. One row per write privilege a role still has,
// on the whole relation or on any one column (`has_any_column_privilege`).
const writeGrantsSql = `
  select c.relname as relation_name, r.rolname as role_name, p.privilege
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  cross join (values ('anon'), ('authenticated')) as r (rolname)
  cross join (values ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE')) as p (privilege)
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')
    and case
      when p.privilege in ('INSERT', 'UPDATE')
        then has_any_column_privilege(r.rolname, c.oid, p.privilege)
      else has_table_privilege(r.rolname, c.oid, p.privilege)
    end
  order by c.relname, r.rolname, p.privilege`;

// Supabase grants `anon` and `authenticated` `SELECT` on a new relation in
// `public` too, which lets the browser's publishable key read it. One row per
// role that can read a relation of the given `relkind`s, on the whole relation
// or on any one column (`has_any_column_privilege`).
const readGrantsSql = (relationKinds: string) => `
  select c.relname as relation_name, r.rolname as role_name
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  cross join (values ('anon'), ('authenticated')) as r (rolname)
  where n.nspname = 'public' and c.relkind in (${relationKinds})
    and has_any_column_privilege(r.rolname, c.oid, 'SELECT')
  order by r.rolname, c.relname`;

// A permissive policy whose `USING` expression is `true` lets its roles read
// every row. `ALL` policies apply to reads too.
const readEveryRowPoliciesSql = `
  select policyname as policy_name, tablename as table_name
  from pg_policies
  where schemaname = 'public' and permissive = 'PERMISSIVE'
    and cmd in ('SELECT', 'ALL') and qual = 'true'
  order by tablename, policyname`;

// The tables and views the browser's roles may read: add one only when its data
// is public by design or a policy limits its rows (Security Standard).
const readGrantAllowlist: readonly string[] = [
  'anon SELECT on player_nationalities',
  'anon SELECT on players',
  'authenticated SELECT on player_nationalities',
  'authenticated SELECT on players',
];

// The policies that may let a role read every row: add one only when its data
// is public by design (Security Standard).
const readEveryRowPolicyAllowlist: readonly string[] = [
  '"Players are readable by every visitor" on players',
];

// Exceptions to invoker and search-path rules by exact regprocedure signature.
// The Security Standard requires maintainer approval in an accepted ADR and
// a reason in the migration. The separate PUBLIC grant check covers all functions.
const functionAllowlist: readonly string[] = [];

type TableRow = { table_name: string; rls_enabled: boolean };
type ViewRow = { view_name: string; security_invoker: boolean };
type FunctionRow = {
  function_name: string;
  security_definer: boolean;
  empty_search_path: boolean;
  public_can_execute: boolean;
};
type ReadGrantRow = { relation_name: string; role_name: string };
type WriteGrantRow = {
  relation_name: string;
  role_name: string;
  privilege: string;
};
type PolicyRow = { policy_name: string; table_name: string };

// `supabase db query -o json` prints a bare array of rows, but wraps them as
// `{ boundary, rows, warning }` when it detects an AI agent (AI_AGENT,
// CLAUDECODE), so accept both shapes.
function queryLocal<TRow>(sql: string): TRow[] {
  const output = execFileSync(
    'npx',
    // `--no-install`: fail without node_modules rather than run an unpinned CLI.
    [
      '--no-install',
      'supabase',
      'db',
      'query',
      `--remote=${localSupabaseDbUrl()}`,
      // A URL counts as a hosted target, which asks for a confirmation that
      // piped input can't answer; a read-only transaction skips it.
      '--read-only',
      '-o',
      'json',
      sql,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const parsed = JSON.parse(output) as TRow[] | { rows?: TRow[] };
  const rows = Array.isArray(parsed) ? parsed : parsed.rows;
  if (!Array.isArray(rows)) {
    throw new Error(`Unexpected supabase db query output: ${output}`);
  }
  return rows;
}

function readGrants(relationKinds: string): string[] {
  return queryLocal<ReadGrantRow>(readGrantsSql(relationKinds)).map(
    (grant) => `${grant.role_name} SELECT on ${grant.relation_name}`,
  );
}

describe('row-level security', () => {
  it('is enabled on every table in the public schema', () => {
    const tables = queryLocal<TableRow>(tablesSql);

    expect(tables.length).toBeGreaterThan(0);
    expect(
      tables.filter((table) => !table.rls_enabled).map((t) => t.table_name),
    ).toEqual([]);
  }, 30_000);

  it('is not skipped by any view in the public schema', () => {
    const views = queryLocal<ViewRow>(viewsSql);

    expect(views.length).toBeGreaterThan(0);
    expect(
      views.filter((view) => !view.security_invoker).map((v) => v.view_name),
    ).toEqual([]);
  }, 30_000);

  it('runs every function in the public schema as its caller with an empty search path', () => {
    const functions = queryLocal<FunctionRow>(functionsSql);

    expect(functions.length).toBeGreaterThan(0);
    expect(
      functions
        .filter(
          (fn) =>
            !functionAllowlist.includes(fn.function_name) &&
            (fn.security_definer || !fn.empty_search_path),
        )
        .map((fn) => fn.function_name),
    ).toEqual([]);
  }, 30_000);

  it('does not let PUBLIC execute any function in the public schema', () => {
    const functions = queryLocal<FunctionRow>(functionsSql);

    expect(functions.length).toBeGreaterThan(0);
    expect(
      functions
        .filter((fn) => fn.public_can_execute)
        .map((fn) => fn.function_name),
    ).toEqual([]);
  }, 30_000);

  it('grants anon and authenticated no write privilege on any table, view, materialized view or foreign table in the public schema', () => {
    expect(
      queryLocal<WriteGrantRow>(writeGrantsSql).map(
        (grant) =>
          `${grant.role_name} ${grant.privilege} on ${grant.relation_name}`,
      ),
    ).toEqual([]);
  }, 30_000);

  // A materialized view or a foreign table can't use RLS, so reading one would
  // skip the policies of the tables it reads.
  it('grants anon and authenticated no read privilege on any materialized view or foreign table in the public schema', () => {
    expect(readGrants("'m', 'f'")).toEqual([]);
  }, 30_000);

  it('grants anon and authenticated read privilege on only the allowlisted tables and views in the public schema', () => {
    expect(readGrants("'r', 'p', 'v'")).toEqual(readGrantAllowlist);
  }, 30_000);

  it('lets only the allowlisted policies in the public schema read every row', () => {
    expect(
      queryLocal<PolicyRow>(readEveryRowPoliciesSql).map(
        (policy) => `"${policy.policy_name}" on ${policy.table_name}`,
      ),
    ).toEqual(readEveryRowPolicyAllowlist);
  }, 30_000);
});
