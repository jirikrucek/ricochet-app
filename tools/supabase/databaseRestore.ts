// The parts of `npm run supabase:restore` (restoreBackup.ts): its checks, and
// the order of its steps. Only Node.js built-ins, so that it starts even
// before `npm ci`, which the Supabase CLI may need (databaseBackup.ts).
import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  type BackupRecord,
  checkBeforeBackup,
  DUMPS,
  type Environment,
  parseEnvironment,
  PROJECT_REFS,
  readDump,
  RECORD_FILE,
} from './databaseBackup.ts';

export type RestoreRequest = {
  environment: Environment;
  folder: string;
  /** The ref of an empty project to restore into, instead of the backup's own. */
  newProject?: string;
};

/** What a restore does outside this file, so the unit test can stand in for it. */
export type RestoreSteps = {
  /** The statements that would empty the project's database; none when it is empty. */
  listContent: (project: string) => Promise<string[]>;
  /** Asks the person, and returns what they typed. */
  ask: (question: string) => Promise<string>;
  /** Takes a new backup of the environment's project, and returns its folder. */
  backUp: (environment: Environment) => string;
  /** Replaces what the project's database holds with the backup, or changes nothing. */
  replaceContent: (project: string, folder: string) => Promise<void>;
  /** Rows per table, as `schema.table`, of every table in the project's database. */
  countTables: (project: string) => Promise<Record<string, number>>;
  log: (message: string) => void;
};

export function parseRestoreRequest(
  args: string[],
): RestoreRequest | undefined {
  const [name, folder, newProject, ...rest] = args;
  const environment = parseEnvironment([name]);
  if (!environment || !folder || rest.length > 0) return undefined;
  if (newProject !== undefined && !/^[a-z]{20}$/.test(newProject)) {
    return undefined;
  }
  return { environment, folder: path.resolve(folder), newProject };
}

/** Reads the backup's record, and refuses a backup that isn't complete. */
export function readBackup(folder: string): BackupRecord {
  const read = (file: string) => {
    try {
      return readFileSync(path.join(folder, file));
    } catch (error) {
      throw new Error(`The backup in ${folder} is incomplete: no ${file}.`, {
        cause: error,
      });
    }
  };

  const record = JSON.parse(read(RECORD_FILE).toString()) as BackupRecord;
  const rows: Record<string, number> = {};
  for (const dump of DUMPS) {
    const dumped = readDump(read(dump.file), dump);
    if (!dumped) {
      throw new Error(
        `The backup in ${folder} is incomplete: empty ${dump.file}.`,
      );
    }
    Object.assign(rows, dumped);
  }
  const differences = compareRows(record.rows, rows);
  if (differences.length > 0) {
    throw new Error(
      `The backup in ${folder} is incomplete. Its files don't have the rows that ${RECORD_FILE} counted:\n${differences.join('\n')}`,
    );
  }
  return record;
}

/**
 * The SQL of `roles.sql` without the settings of Supabase's own roles. A hosted
 * project's dump has some, which only a superuser may change. These are the
 * roles the CLI's dump calls reserved, except `anon`, `authenticated`,
 * `authenticator`, `postgres` and `service_role`, whose settings are restored.
 * The restore by hand in the Backup Guide leaves out the same: change both
 * together.
 */
export function restorableRoles(sql: string): string {
  return sql.replaceAll(
    /^ALTER ROLE "(supabase_[^"]*|cli_login_[^"]*|dashboard_user|pgbouncer|pgsodium_key(holder|iduser|maker)|pgtle_admin)" .*\n/gm,
    '',
  );
}

/** A line for each table whose number of rows isn't the expected one. */
export function compareRows(
  expected: Record<string, number>,
  actual: Record<string, number>,
): string[] {
  return Object.entries(expected)
    .filter(([table, count]) => actual[table] !== count)
    .map(
      ([table, count]) =>
        `  ${table}: ${actual[table] ?? 'no such table'}, not ${count}`,
    );
}

/**
 * The project to restore into. It must be empty, which only its database can
 * tell, unless it is the environment's own and the backup came from it. Refuses
 * what never fits, so Production's private data can't end up in Preview.
 */
export function chooseTarget(
  { environment, newProject }: RestoreRequest,
  record: BackupRecord,
): { project: string; mustBeEmpty: boolean } {
  if (record.environment !== environment) {
    throw new Error(
      `This is a backup of ${record.environment}, not of ${environment}.`,
    );
  }
  const project = newProject ?? record.project;
  const owner = Object.entries(PROJECT_REFS).find(([, ref]) => ref === project);
  if (owner && owner[0] !== environment) {
    throw new Error(
      `The project ${project} is ${owner[0]}, and this is a backup of ${environment}.`,
    );
  }
  if (environment === 'local' && project !== PROJECT_REFS.local) {
    throw new Error(
      'A backup of the local stack goes only into a local stack.',
    );
  }
  if (!newProject && project !== PROJECT_REFS[environment]) {
    throw new Error(
      `The backup came from the project ${project}, which is no longer ${environment}. To restore it, add the ref of an empty project.`,
    );
  }
  // Only the environment's project may hold something, because the backup
  // before the restore is always one of that project.
  const isOwn =
    project === record.project && project === PROJECT_REFS[environment];
  return { project, mustBeEmpty: !isOwn };
}

/** Restores a backup, and returns whether every table has the backup's rows. */
export async function restore(
  root: string,
  request: RestoreRequest,
  steps: RestoreSteps,
  platform: NodeJS.Platform = process.platform,
): Promise<boolean> {
  const { environment, folder } = request;
  checkBeforeBackup(root, environment, platform);
  const record = readBackup(folder);
  const { project, mustBeEmpty } = chooseTarget(request, record);

  const isEmpty = (await steps.listContent(project)).length === 0;
  if (mustBeEmpty && !isEmpty) {
    throw new Error(
      `The project ${project} is neither empty nor the ${environment} project the backup came from. Nothing was changed.`,
    );
  }

  steps.log(
    `\nEnvironment: ${environment}\nProject:     ${project}${isEmpty ? ' (empty)' : ''}\nBackup of:   ${record.createdAt}\n`,
  );
  if (!isEmpty) {
    steps.log(
      'This replaces everything in the database. What was written after the backup is lost.',
    );
  }
  const answer = await steps.ask(`Type ${environment} to restore: `);
  if (answer.trim() !== environment) {
    throw new Error('The answer is another one. Nothing was changed.');
  }

  if (!isEmpty) {
    steps.log('\nBacking up the database as it is now.');
    steps.log(`Backup saved in ${steps.backUp(environment)}.`);
  }
  steps.log('\nRestoring.');
  await steps.replaceContent(project, folder);

  let counts: Record<string, number>;
  try {
    counts = await steps.countTables(project);
  } catch (error) {
    throw new Error(
      'The backup is restored, but its rows could not be counted. Check them, and go on with docs/guides/backup-guide.md#after-a-restore.',
      { cause: error },
    );
  }
  const differences = compareRows(record.rows, counts);
  steps.log(
    differences.length === 0
      ? '\nRestored. Every table has as many rows as the backup.'
      : `\nRestored, but these tables don't have as many rows as the backup:\n${differences.join('\n')}`,
  );
  return differences.length === 0;
}
