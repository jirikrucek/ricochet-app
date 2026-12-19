import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { licenseProblems, type Lockfile } from './licenses.ts';
import { findRepoRoot } from './repoRoot.ts';

// Fails when a dependency in any tracked package-lock.json has a license that
// is not known to be compatible with AGPL-3.0 (checks/licenses.ts). Reads the
// lockfiles alone, so it needs no install and covers the packages of every
// platform.

const root = findRepoRoot(import.meta.dirname);
const files = execFileSync(
  'git',
  ['ls-files', '-z', '--', 'package-lock.json', '*/package-lock.json'],
  { cwd: root, encoding: 'utf8' },
)
  .split('\0')
  .filter(Boolean);

if (files.length === 0) {
  console.error('git tracks no package-lock.json, so nothing was checked.');
  process.exit(1);
}

const problems = licenseProblems(
  Object.fromEntries(
    files.map((file) => [
      file,
      JSON.parse(readFileSync(path.join(root, file), 'utf8')) as Lockfile,
    ]),
  ),
);

if (problems.length > 0) {
  console.error(
    `${problems.length} dependency license problem(s). See "Licenses" in docs/guides/dependencies-guide.md:`,
  );
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log(
  `Every dependency in ${files.join(' and ')} has a license compatible with AGPL-3.0.`,
);
