// The parts of `npm run supabase:backup` (takeBackup.ts): its checks, its dumps
// and the record it writes. `npm run supabase:restore` shares them. Only Node.js
// built-ins, because both run from a checkout without `npm ci`
// (docs/guides/backup-guide.md).
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const ENVIRONMENTS = ['preview', 'production', 'local'] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

/**
 * The Supabase project ref of each environment. Fixed here and never asked
 * for, so a slip at the keyboard can't save Production in the folder of
 * Preview's backups, where agents can read it. The unit test only repeats the
 * refs: nothing checks them against the Supabase projects. A ref is no secret:
 * the app sends it to every browser as part of the Supabase URL.
 */
export const PROJECT_REFS: Record<Environment, string> = {
  preview: 'vjqulnvzjhryhflypsfu',
  production: 'rhikwydspekvxdauvcmx',
  local: 'local',
};

/** What backup.json holds. A backup without the file is incomplete. */
export type BackupRecord = {
  environment: Environment;
  /** The project's ref, or `local`. */
  project: string;
  createdAt: string;
  /** Rows per table, as `schema.table`, counted in the two data files. */
  rows: Record<string, number>;
};

export const RECORD_FILE = 'backup.json';

// The dumps of Supabase's guide, in the order a restore reads them:
// https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
// The Backup Guide has the same dumps by hand: change both together.
// `holds` is what a dump that isn't empty has: the CLI writes its `SET` lines
// even when it dumps nothing. A database may have no role statement to dump,
// so for the roles only a blank file counts as empty.
export const DUMPS: { file: string; args: string[]; holds: RegExp }[] = [
  { file: 'roles.sql', args: ['--role-only'], holds: /\S/ },
  { file: 'schema.sql', args: [], holds: /^CREATE /m },
  {
    file: 'data.sql',
    args: [
      '--data-only',
      '--use-copy',
      '--exclude=storage.buckets_vectors',
      '--exclude=storage.vector_indexes',
    ],
    holds: /^COPY /m,
  },
  {
    file: 'history_schema.sql',
    args: ['--schema=supabase_migrations'],
    holds: /^CREATE TABLE /m,
  },
  {
    file: 'history_data.sql',
    args: ['--data-only', '--use-copy', '--schema=supabase_migrations'],
    holds: /^COPY /m,
  },
];

export function parseEnvironment(args: string[]): Environment | undefined {
  return args.length === 1
    ? ENVIRONMENTS.find((environment) => environment === args[0])
    : undefined;
}

function backupsFolder(root: string, environment: Environment): string {
  return path.join(root, 'supabase/data', environment, 'backups');
}

/**
 * Checks what a backup needs, and a restore too, since it takes a backup first.
 * Returns the folder to save the backup in. It refuses a hosted project
 * anywhere but on macOS, which keeps an agent in the dev container, a Linux
 * one, from using the scripts to get past the hook that blocks hosted projects.
 */
export function checkBeforeBackup(
  root: string,
  environment: Environment,
  platform: NodeJS.Platform = process.platform,
): string {
  if (environment !== 'local' && platform !== 'darwin') {
    throw new Error(
      `A person backs up and restores ${environment} on macOS, never in the dev container (docs/guides/backup-guide.md). Only \`local\` works here.`,
    );
  }

  const folder = backupsFolder(root, environment);
  const ignored = spawnSync(
    'git',
    ['-C', root, 'check-ignore', '--quiet', path.join(folder, RECORD_FILE)],
    { stdio: 'ignore' },
  );
  if (ignored.status !== 0) {
    throw new Error(
      `Git doesn't ignore ${folder}, so a backup there could be committed. Nothing was saved.`,
    );
  }

  const docker = spawnSync('docker', ['ps', '--quiet'], { stdio: 'ignore' });
  if (docker.status !== 0) {
    throw new Error(
      'Docker is not running. Start it and try again: pg_dump and psql run in a container.',
    );
  }
  return folder;
}

// `npx` with the version package-lock.json pins: it uses node_modules when it
// has that version, and otherwise downloads it, so no `npm ci` is needed.
// `--min-release-age=0`, since the wait in .npmrc would fail that download, and
// with it the backup, while the pinned version is under 7 days old.
export function supabaseCli(root: string): string[] {
  const lock = JSON.parse(
    readFileSync(path.join(root, 'package-lock.json'), 'utf8'),
  ) as { packages: Record<string, { version?: string } | undefined> };
  const version = lock.packages['node_modules/supabase']?.version;
  if (!version) throw new Error('package-lock.json has no supabase entry.');
  return ['--yes', '--min-release-age=0', `supabase@${version}`];
}

/** The rows of each table in a data dump, counted in its COPY blocks. */
export function countRows(dump: Buffer): Record<string, number> {
  const rows: Record<string, number> = {};
  let table: string | undefined;
  // Line by line from the buffer: a string can't hold a dump over 512 MB.
  for (let start = 0; start < dump.length;) {
    const newline = dump.indexOf('\n', start);
    const end = newline === -1 ? dump.length : newline;
    const line = dump.toString('utf8', start, end);
    start = end + 1;
    if (table === undefined) {
      const copy = /^COPY "(.+?)"\."(.+?)" .*FROM stdin;$/.exec(line);
      if (copy) {
        table = `${copy[1]}.${copy[2]}`;
        rows[table] = 0;
      }
    } else if (line === '\\.') {
      table = undefined;
    } else {
      rows[table] += 1;
    }
  }
  if (table !== undefined) {
    throw new Error(`The dump ends in the middle of the table ${table}.`);
  }
  return rows;
}

/** The rows of a dump's tables, or undefined when the dump is empty. */
export function readDump(
  dump: Buffer,
  { args, holds }: (typeof DUMPS)[number],
): Record<string, number> | undefined {
  if (!holds.test(dump.toString('utf8', 0, 1024 * 1024))) return undefined;
  return args.includes('--data-only') ? countRows(dump) : {};
}

/**
 * Dumps the environment's database into a new folder among its backups, and
 * returns the folder's path and the record. The record is written last, and a
 * failure removes the new folder, so an incomplete backup never looks like a
 * complete one.
 */
export function backUp(
  root: string,
  environment: Environment,
  now = new Date(),
): { target: string; record: BackupRecord } {
  // Also for the files the CLI creates: only the user may read them.
  process.umask(0o077);
  const folder = backupsFolder(root, environment);
  mkdirSync(folder, { recursive: true });
  const createdAt = now.toISOString();
  const target = path.join(
    folder,
    createdAt.replace(/\.\d+Z$/, 'Z').replaceAll(':', '-'),
  );
  mkdirSync(target);

  const project = PROJECT_REFS[environment];
  try {
    const cli = supabaseCli(root);
    // A project ref needs only the login of `supabase login`: no link, and no
    // password, since the CLI creates a temporary login role.
    const remote = environment === 'local' ? [] : [`--remote=${project}`];
    const rows: Record<string, number> = {};
    for (const dump of DUMPS) {
      const { file, args } = dump;
      const saved = path.join(target, file);
      const { status } = spawnSync(
        'npx',
        [...cli, 'db', 'dump', ...remote, ...args, '--file', saved],
        { cwd: root, stdio: 'inherit' },
      );
      if (status !== 0) throw new Error(`The dump of ${file} failed.`);
      const dumped = readDump(readFileSync(saved), dump);
      if (!dumped) throw new Error(`The dump of ${file} is empty.`);
      Object.assign(rows, dumped);
    }
    const record = { environment, project, createdAt, rows };
    writeFileSync(
      path.join(target, RECORD_FILE),
      `${JSON.stringify(record, null, 2)}\n`,
    );
    return { target, record };
  } catch (error) {
    rmSync(target, { recursive: true, force: true });
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${reason} No backup was saved.`, { cause: error });
  }
}
