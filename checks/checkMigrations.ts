import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { MIGRATIONS_FOLDER } from '../.github/scripts/migration-files.ts';
import { resolveBaseRef } from './baseRef.ts';
import { checkMigrations, type Finding, type Migration } from './migrations.ts';
import { findRepoRoot } from './repoRoot.ts';

// Fails when a migration the branch adds isn't newer than the newest one on
// BASE_REF (default main, preferring origin/main when it exists), and warns
// when the branch changes a migration that is there. Checks the working tree
// at the given root, so a migration not committed yet is checked too.

const root = path.resolve(process.argv[2] ?? findRepoRoot(import.meta.dirname));

const git = (...args: string[]) =>
  execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

const baseRef = resolveBaseRef(root);
let mergeBase: string;
try {
  mergeBase = git('merge-base', '--end-of-options', 'HEAD', baseRef).trim();
} catch {
  console.error(
    `No merge base of HEAD with ${baseRef}, so the branch's migrations can't be told from main's. Fetch it (git fetch origin ${baseRef.replace(/^origin\//, '')}), or name the base branch in BASE_REF.`,
  );
  process.exit(1);
}

const isSql = (file: string) => file.endsWith('.sql');

function migrationsAt(revision: string): Migration[] {
  return git(
    'ls-tree',
    '-z',
    '--name-only',
    revision,
    '--',
    `${MIGRATIONS_FOLDER}/`,
  )
    .split('\0')
    .filter(isSql)
    .map((file) => ({
      file: path.posix.basename(file),
      sql: git('show', `${revision}:${file}`),
    }));
}

function migrationsInWorkingTree(): Migration[] {
  const folder = path.join(root, MIGRATIONS_FOLDER);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter(isSql)
    .sort()
    .map((file) => ({
      file,
      sql: readFileSync(path.join(folder, file), 'utf8'),
    }));
}

const branch = migrationsInWorkingTree();
const { newest, failures, warnings } = checkMigrations({
  base: migrationsAt(mergeBase),
  branch,
  main: migrationsAt(baseRef),
});

// One line, so a file name can't start a workflow command of its own.
const describe = ({ file, problem }: Finding) =>
  `${MIGRATIONS_FOLDER}/${file}: ${problem}`.replace(/[\r\n]+/g, ' ');

// What a change to a migration on main does to Production, and what to do.
const ADVICE =
  'Production keeps its version of a migration it has applied, and if no file has its timestamp any more, the Production migration job fails and holds back every new frontend. Restore the file and put the change in a new migration, unless Production never applied this one (docs/guides/deployment-guide.md#releasing-a-database-change).';

if (warnings.length > 0) {
  console.warn(
    `${warnings.length} change(s) to migrations on ${baseRef}. ${ADVICE}`,
  );
  for (const warning of warnings) {
    // The annotation is all the pull request shows, since the check passes.
    // GitHub reads it from stdout.
    if (process.env.GITHUB_ACTIONS) {
      console.log(
        `::warning title=Migrations::${describe(warning)}. ${ADVICE}`,
      );
    } else {
      console.warn(`  ${describe(warning)}`);
    }
  }
}

if (failures.length > 0) {
  console.error(
    `${failures.length} migration(s) the branch adds can't be released after those on ${baseRef}. Name each <14-digit timestamp>_<name>.sql${newest ? `, with a timestamp newer than ${newest}` : ''}. If Preview already applied one, take it back first (docs/guides/deployment-guide.md#repairing-preview):`,
  );
  for (const failure of failures) console.error(`  ${describe(failure)}`);
  process.exitCode = 1;
} else {
  console.log(
    `Every migration the branch adds is newer than those on ${baseRef}.`,
  );
}
