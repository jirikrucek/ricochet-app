// `npm run supabase:backup -- <preview|production|local>`: saves a full backup
// of a Supabase database (docs/guides/backup-guide.md).
import { createInterface } from 'node:readline/promises';

import { findRepoRoot } from '../../checks/repoRoot.ts';
import {
  backupsFolder,
  backUp,
  ENVIRONMENTS,
  type Environment,
  listProjects,
  LOCAL_STACK,
  parseEnvironment,
  type Project,
  requireDocker,
  requireHostForHosted,
  requireIgnored,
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

async function chooseProject(
  root: string,
  environment: Environment,
): Promise<Project> {
  if (environment === 'local') return LOCAL_STACK;
  const projects = listProjects(root);
  projects.forEach(({ ref, name }, index) => {
    console.log(`${index + 1}. ${name} (${ref})`);
  });
  const answer = await ask(`Number of the ${environment} project: `);
  const project = projects[Number(answer) - 1];
  if (!project) throw new Error(`No project has the number "${answer}".`);
  return project;
}

async function main(environment: Environment) {
  const root = findRepoRoot(import.meta.dirname);
  const folder = backupsFolder(root, environment);
  requireHostForHosted(environment);
  requireIgnored(root, folder);
  requireDocker();

  const project = await chooseProject(root, environment);
  console.log(
    `\nEnvironment: ${environment}\nProject:     ${project.name} (${project.ref})\nSaved in:    ${folder}`,
  );
  const answer = await ask(`Type "${environment}" to back it up: `);
  if (answer !== environment) throw new Error('Not confirmed. Nothing saved.');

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
