// `npm run supabase:backup -- <preview|production|local>`: saves a full backup
// of a Supabase database (docs/guides/backup-guide.md).
import { findRepoRoot } from '../../checks/repoRoot.ts';
import {
  backUp,
  checkBeforeBackup,
  ENVIRONMENTS,
  type Environment,
  parseEnvironment,
  PROJECT_REFS,
} from './databaseBackup.ts';

function main(environment: Environment) {
  const root = findRepoRoot(import.meta.dirname);
  const folder = checkBeforeBackup(root, environment);
  console.log(
    `\nEnvironment: ${environment}\nProject:     ${PROJECT_REFS[environment]}\nSaved in:    ${folder}\n`,
  );

  const { target, record } = backUp(root, environment);
  console.log(`\nBackup saved in ${target}. Rows per table that has any:`);
  for (const [table, count] of Object.entries(record.rows)) {
    if (count > 0) console.log(`  ${table}: ${count}`);
  }
  if (environment === 'production') {
    console.log(
      "\nMove this folder out of the repository's folders now (docs/guides/backup-guide.md).",
    );
  }
}

const environment = parseEnvironment(process.argv.slice(2));
if (!environment) {
  console.error(
    `Usage: npm run supabase:backup -- <${ENVIRONMENTS.join('|')}>`,
  );
  process.exit(2);
}
try {
  main(environment);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
