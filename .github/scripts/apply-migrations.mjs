// Applies the migrations in supabase/migrations/ that a hosted Supabase
// database doesn't have yet, for the preview-migrations and
// production-migrations workflows (docs/guides/deployment-guide.md).
//
// Before it changes anything, it compares the files with the database's
// migration history and stops when the two don't fit.
//
// The repository's Actions logs are public, and an error of the Supabase CLI
// can hold a row's values or the connection's details. So the CLI's output is
// never printed: only migration names and the Postgres error code are.
//
// Environment:
//   MIGRATIONS_DB_URL  the database's session pooler connection string
//
// Usage: node apply-migrations.mjs [--refuse-edited]
//   --refuse-edited  stop, rather than warn, when the SQL of an applied
//                    migration differs from its file

import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const FOLDER = 'supabase/migrations';
const REPAIR =
  'See "Repairing Preview" in docs/guides/deployment-guide.md#repairing-preview.';

class Stop extends Error {}

/** Shows a message on the run's page, in one line, so a name from the database can't start a workflow command. */
function annotate(level, message) {
  console.log(
    `::${level} title=Migrations::${message.replace(/[\r\n]+/g, ' ')}`,
  );
}

/** Runs the Supabase CLI against the database, keeping its output out of the log. */
function supabase(...args) {
  const run = spawnSync(
    'supabase',
    [...args, `--remote=${process.env.MIGRATIONS_DB_URL}`],
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      // The history holds the SQL of every migration; the default is 1 MiB.
      maxBuffer: 256 * 1024 * 1024,
    },
  );
  // Not run.error itself: its message and spawnargs hold the connection string.
  if (run.error) {
    throw new Stop(`Could not run the Supabase CLI (${run.error.code}).`);
  }
  const code = /SQLSTATE[ :]*([0-9A-Z]{5})\b/.exec(run.stdout + run.stderr);
  return {
    ok: run.status === 0,
    stdout: run.stdout,
    reason: code ? `Postgres error ${code[1]}` : 'no Postgres error code',
  };
}

/** The migrations the database has, oldest first. */
function readHistory() {
  const run = supabase(
    'db',
    'query',
    '--read-only',
    '-o',
    'json',
    'select version, name, statements from supabase_migrations.schema_migrations order by version',
  );
  if (!run.ok) {
    throw new Stop(
      `Could not read the database's migration history (${run.reason}). Check in the Supabase dashboard whether the project is paused, and resume it if so. Otherwise check the MIGRATIONS_DB_URL secret.`,
    );
  }
  try {
    // A bare array, or { rows } when the CLI detects an AI agent.
    const parsed = JSON.parse(run.stdout);
    const rows = Array.isArray(parsed) ? parsed : parsed.rows;
    return rows.map(({ version, name, statements }) => ({
      version: String(version),
      name: `${version}_${name}`,
      sql: (statements ?? []).join(';\n'),
    }));
  } catch {
    // Not the parse error: its message can quote the output.
    throw new Stop('Could not understand the migration history the CLI read.');
  }
}

function readFiles() {
  return readdirSync(FOLDER)
    .filter((file) => file.endsWith('.sql'))
    .sort()
    .map((file) => {
      const match = /^(\d{14})_\w+\.sql$/.exec(file);
      if (!match) {
        throw new Stop(
          `A file in ${FOLDER} is not named <14-digit timestamp>_<name>.sql.`,
        );
      }
      return {
        version: match[1],
        name: file.slice(0, -'.sql'.length),
        sql: readFileSync(join(FOLDER, file), 'utf8'),
      };
    });
}

// Quoted text, whose every character counts (a string, a name, a dollar-quoted
// body or a block comment), or a run of what separates words and statements.
const TOKENS =
  /(?<quoted>\b[Ee]'(?:[^'\\]|\\.|'')*'|'[^']*'|"[^"]*"|(?<tag>\$\w*\$)[\s\S]*?\k<tag>|\/\*[\s\S]*?\*\/)|(?:--.*|[\s;])+/g;

// The history holds a migration's statements without the semicolons and blank
// lines between them. `--` comments outside quoted text don't count, so
// rewording one in an applied migration is no edit. An edit can go unnoticed
// after a nested block comment, a string continued on the next line, or a
// dollar tag with a letter outside a-z.
const comparable = (sql) =>
  sql.replace(TOKENS, (...match) => match.at(-1).quoted ?? ' ').trim();

const list = (migrations) => migrations.map(({ name }) => name).join(', ');

/** The migrations to apply. Stops when the files and the history don't fit. */
function findPending(files, history, refuseEdited) {
  const byVersion = new Map(files.map((file) => [file.version, file]));
  const applied = new Set(history.map(({ version }) => version));

  const unknown = history.filter(({ version }) => !byVersion.has(version));
  if (unknown.length > 0) {
    throw new Stop(
      `The database has migrations that ${FOLDER} doesn't: ${list(unknown)}. If main has them, update the branch from main. Otherwise they come from another pull request, open or closed unmerged, or were renamed here. ${REPAIR}`,
    );
  }

  const edited = history.filter(
    ({ version, sql }) =>
      comparable(sql) !== comparable(byVersion.get(version).sql),
  );
  if (edited.length > 0) {
    const found = `These migrations were edited after they were applied: ${list(edited)}. The database keeps the old version.`;
    if (refuseEdited) {
      throw new Stop(`${found} ${REPAIR}`);
    }
    annotate(
      'warning',
      `${found} See docs/guides/deployment-guide.md#an-edited-migration-in-production.`,
    );
  }

  const pending = files.filter(({ version }) => !applied.has(version));
  const newest = history.at(-1)?.version ?? '';
  const late = pending.filter(({ version }) => version < newest);
  if (late.length > 0) {
    throw new Stop(
      `These migrations are older than the newest one the database has, ${newest}: ${list(late)}. Rename each to a newer timestamp.`,
    );
  }
  return pending;
}

function applyMigrations(refuseEdited) {
  if (!process.env.MIGRATIONS_DB_URL) {
    throw new Stop(
      'Add the MIGRATIONS_DB_URL secret to the GitHub environment (docs/guides/deployment-guide.md).',
    );
  }

  const pending = findPending(readFiles(), readHistory(), refuseEdited);
  if (pending.length === 0) {
    console.log('No new migration: the database has them all.');
    return;
  }

  console.log(`Applying: ${list(pending)}`);
  const push = supabase('db', 'push', '--yes');

  // The history says what was applied, whatever the CLI reported.
  let history;
  try {
    history = readHistory();
  } catch (error) {
    if (!(error instanceof Stop)) throw error;
    const outcome = push.ok ? 'reported success' : `failed (${push.reason})`;
    throw new Stop(
      `The CLI ${outcome}, but the database could not be read afterwards, so what was applied is unknown. ${error.message} Then re-run all jobs: the run compares again before it changes anything.`,
    );
  }
  const after = new Set(history.map(({ version }) => version));
  const missing = pending.filter(({ version }) => !after.has(version));
  const done = pending.filter(({ version }) => after.has(version));
  if (done.length > 0) console.log(`Applied: ${list(done)}`);
  if (missing.length > 0) {
    throw new Stop(
      `Stopped at ${missing[0].name} (${push.reason}). To see the full error, apply it to a local database: npx supabase db reset. An error that depends on the hosted rows shows only its code here.`,
    );
  }
  if (!push.ok) {
    throw new Stop(
      `Every migration was applied, but the CLI then failed (${push.reason}).`,
    );
  }
}

const { values } = parseArgs({
  options: { 'refuse-edited': { type: 'boolean', default: false } },
});

try {
  applyMigrations(values['refuse-edited']);
} catch (error) {
  // Any other error may quote what the CLI printed, so name only its type.
  const message =
    error instanceof Stop ? error.message : `Unexpected ${error?.name}.`;
  annotate('error', message);
  process.exitCode = 1;
}
