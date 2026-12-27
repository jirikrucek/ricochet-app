// The parts of `npm run supabase:backup` (takeBackup.ts): its checks, its dumps
// and the record it writes. Only Node.js built-ins, because it runs from a
// checkout without `npm ci` (docs/guides/backup-guide.md).
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const ENVIRONMENTS = ['preview', 'production', 'local'] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

/** A hosted Supabase project, or the local stack, whose ref is `local`. */
export type Project = { ref: string; name: string };

export const LOCAL_STACK: Project = { ref: 'local', name: 'local' };

/** What backup.json holds. A backup without the file is incomplete. */
export type BackupRecord = {
  environment: Environment;
  project: Project;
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
const DUMPS: { file: string; args: string[]; holds: RegExp }[] = [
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

/**
 * Checks what a backup needs, and returns the folder to save it in. It refuses
 * a hosted project anywhere but on macOS, which keeps an agent in the dev
 * container, a Linux one, from using the script to get past the hook that
 * blocks hosted projects.
 */
export function checkBeforeBackup(
  root: string,
  environment: Environment,
  platform: NodeJS.Platform = process.platform,
): string {
  if (environment !== 'local' && platform !== 'darwin') {
    throw new Error(
      `A person backs up ${environment} on macOS, never in the dev container (docs/guides/backup-guide.md). Only \`local\` works here.`,
    );
  }

  const folder = path.join(root, 'supabase/data', environment, 'backups');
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
      'Docker is not running. Start it and try again: the Supabase CLI runs pg_dump in a container.',
    );
  }
  return folder;
}

// `npx` with the version package-lock.json pins: it uses node_modules when it
// has that version, and otherwise downloads it, so no `npm ci` is needed.
function supabaseCli(root: string): string[] {
  const lock = JSON.parse(
    readFileSync(path.join(root, 'package-lock.json'), 'utf8'),
  ) as { packages: Record<string, { version?: string } | undefined> };
  const version = lock.packages['node_modules/supabase']?.version;
  if (!version) throw new Error('package-lock.json has no supabase entry.');
  return ['--yes', `supabase@${version}`];
}

export function listProjects(root: string): Project[] {
  const { status, stdout } = spawnSync(
    'npx',
    [...supabaseCli(root), 'projects', 'list', '--output-format', 'json'],
    { cwd: root, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] },
  );
  if (status !== 0) {
    throw new Error(
      'Could not list your Supabase projects. Run `npx supabase login` once, then try again.',
    );
  }
  const { projects } = JSON.parse(stdout) as {
    projects: { id: string; name: string }[];
  };
  return projects.map(({ id, name }) => ({ ref: id, name }));
}

/**
 * The project a person named. They type the whole name, so a slip on a number
 * or a yes can't save Production in the folder of Preview's backups, where
 * agents can read it. It can't catch a wrong environment argument: only the
 * person knows which project is Preview's.
 */
export function findProject(projects: Project[], name: string): Project {
  const named = projects.filter((project) => project.name === name);
  if (named.length !== 1) {
    throw new Error(
      `${named.length === 0 ? 'No project' : 'More than one project'} has the name "${name}". Nothing was saved.`,
    );
  }
  return named[0];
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

/**
 * Dumps the database into a new folder in `folder` and returns its path and
 * record. The record is written last, and a failure removes the new folder, so
 * an incomplete backup never looks like a complete one.
 */
export function backUp(
  root: string,
  folder: string,
  environment: Environment,
  project: Project,
  now = new Date(),
): { target: string; record: BackupRecord } {
  // Also for the files the CLI creates: only the user may read them.
  process.umask(0o077);
  mkdirSync(folder, { recursive: true });
  const createdAt = now.toISOString();
  const target = path.join(
    folder,
    createdAt.replace(/\.\d+Z$/, 'Z').replaceAll(':', '-'),
  );
  mkdirSync(target);

  try {
    const cli = supabaseCli(root);
    // A project ref needs only the login of `supabase login`: no link, and no
    // password, since the CLI creates a temporary login role.
    const remote = environment === 'local' ? [] : [`--remote=${project.ref}`];
    const rows: Record<string, number> = {};
    for (const { file, args, holds } of DUMPS) {
      const saved = path.join(target, file);
      const { status } = spawnSync(
        'npx',
        [...cli, 'db', 'dump', ...remote, ...args, '--file', saved],
        { cwd: root, stdio: 'inherit' },
      );
      if (status !== 0) throw new Error(`The dump of ${file} failed.`);
      const dump = readFileSync(saved);
      if (!holds.test(dump.toString('utf8', 0, 1024 * 1024))) {
        throw new Error(`The dump of ${file} is empty.`);
      }
      if (args.includes('--data-only')) Object.assign(rows, countRows(dump));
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
