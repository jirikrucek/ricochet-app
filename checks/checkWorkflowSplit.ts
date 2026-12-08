import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { findRepoRoot } from './repoRoot.ts';
import { describeViolation, findViolations } from './workflowSplit.ts';

// Fails when a job in .github/workflows/ holds a write permission and runs
// third-party code (GitHub Automation Guide, "Third-party code never shares a
// job with a write token"). Reads the workflows of the repository at the
// given root (default: this checkout). Runs as part of `npm run lint:workflows`,
// next to zizmor, which doesn't check the split.

const root = path.resolve(process.argv[2] ?? findRepoRoot(import.meta.dirname));
const folder = path.join(root, '.github/workflows');

const files = readdirSync(folder)
  .filter((name) => /\.ya?ml$/.test(name))
  .sort();

const problems = files.flatMap((name) =>
  findViolations(
    `.github/workflows/${name}`,
    readFileSync(path.join(folder, name), 'utf8'),
  ).map(describeViolation),
);

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

console.log(
  `No job of the ${files.length} workflows holds a write permission and runs third-party code.`,
);
