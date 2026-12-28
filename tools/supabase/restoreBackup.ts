// `npm run supabase:restore -- <preview|production|local> <backup folder> [<ref
// of an empty project>]`: restores a backup that `npm run supabase:backup` took
// (docs/guides/backup-guide.md).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';

import { findRepoRoot } from '../../checks/repoRoot.ts';
import { backUp, DUMPS, ENVIRONMENTS } from './databaseBackup.ts';
import {
  parseRestoreRequest,
  restorableRoles,
  restore,
  type RestoreRequest,
} from './databaseRestore.ts';
import { runSql } from './psql.ts';

const EMPTY_DATABASE = readFileSync(
  path.join(import.meta.dirname, 'emptyDatabase.sql'),
);

const COUNT_TABLES = `
begin;
set role postgres;
select coalesce(json_object_agg(
  schemaname || '.' || tablename,
  (xpath('/row/n/text()', query_to_xml(
    format('select count(*) as n from %I.%I', schemaname, tablename), true, true, ''
  )))[1]::text::bigint
), '{}')
from pg_tables
where schemaname not in ('pg_catalog', 'information_schema')
  and has_table_privilege(format('%I.%I', schemaname, tablename), 'select');
commit;
`;

/**
 * One transaction with its own `commit` at the end: when a file can't be read
 * to its end, psql never gets the `commit`, and the database stays as it was.
 */
function* restoreSql(folder: string) {
  yield 'begin;\n';
  yield EMPTY_DATABASE;
  for (const { file } of DUMPS) {
    const sql = readFileSync(path.join(folder, file));
    yield file === 'roles.sql' ? restorableRoles(sql.toString()) : sql;
    yield '\nreset all;\n';
  }
  yield 'commit;\n';
}

function run(request: RestoreRequest): Promise<boolean> {
  const root = findRepoRoot(import.meta.dirname);
  return restore(root, request, {
    listContent: async (project) =>
      JSON.parse(
        await runSql(
          root,
          project,
          ['begin;\n', EMPTY_DATABASE, 'rollback;\n'],
          ['list_only=1'],
        ),
      ) as string[],
    ask: async (question) => {
      const terminal = createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      try {
        return await terminal.question(question);
      } finally {
        terminal.close();
      }
    },
    backUp: (environment) => backUp(root, environment).target,
    replaceContent: async (project, folder) => {
      try {
        await runSql(root, project, restoreSql(folder));
      } catch (error) {
        throw new Error(
          'The restore failed, and the database is as it was before. If the connection was lost at the very end, it may be restored already: run this again. A new project that is then refused as not empty has been restored.',
          { cause: error },
        );
      }
    },
    countTables: async (project) =>
      JSON.parse(await runSql(root, project, [COUNT_TABLES])) as Record<
        string,
        number
      >,
    log: console.log,
  });
}

const request = parseRestoreRequest(process.argv.slice(2));
if (!request) {
  console.error(
    `Usage: npm run supabase:restore -- <${ENVIRONMENTS.join('|')}> <backup folder> [<ref of an empty project>]`,
  );
  process.exit(2);
}
try {
  const complete = await run(request);
  console.log('What to do next: docs/guides/backup-guide.md#after-a-restore');
  if (!complete) process.exitCode = 1;
} catch (error) {
  // With its causes, which say why a restore failed. A failed backup's message
  // already holds its cause's.
  let previous = '';
  for (let cause = error; cause; cause = (cause as Error).cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    if (!previous.includes(message)) console.error(message);
    previous = message;
  }
  process.exitCode = 1;
}
