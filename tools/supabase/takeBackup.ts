// `npm run supabase:backup -- <preview|production|local>`: saves a full backup
// of a Supabase database (docs/guides/backup-guide.md).
import { createInterface } from 'node:readline/promises';

import { findRepoRoot } from '../../checks/repoRoot.ts';
import {
  backUp,
  checkBeforeBackup,
  ENVIRONMENTS,
  type Environment,
  findProject,
  listProjects,
  LOCAL_STACK,
  parseEnvironment,
} from './databaseBackup.ts';

async function ask(question: string): Promise<string> {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    return (await prompt.question(question)).trim();
  } finally {
    prompt.close();
  }
}

async function main(environment: Environment) {
  const root = findRepoRoot(import.meta.dirname);
  const folder = checkBeforeBackup(root, environment);

  const projects = environment === 'local' ? [LOCAL_STACK] : listProjects(root);
  console.log(
    `\nEnvironment: ${environment}\nSaved in:    ${folder}\nProjects:`,
  );
  for (const { ref, name } of projects) console.log(`  ${name} (${ref})`);
  const project = findProject(
    projects,
    await ask(`Type the name of the ${environment} project to back it up: `),
  );

  const { target, record } = backUp(root, folder, environment, project);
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
  await main(environment);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
