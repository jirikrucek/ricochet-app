import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  findBrokenReferences,
  isAdr,
  type ReferenceKinds,
} from './docReferences.ts';
import {
  isSkillDocument,
  readRepositoryReferences,
} from './repositoryReferences.ts';
import { findRepoRoot } from './repoRoot.ts';
import { coveringNames, uncoveredFiles } from './triageCovers.ts';

// Check general documentation and spec references in the tracked tree at
// the given root, which can be a checkout of an older commit.
const root = path.resolve(process.argv[2] ?? findRepoRoot(import.meta.dirname));
const { tracked, repository } = readRepositoryReferences(root);

const LINKS =
  /^(AGENTS|CLAUDE|DESIGN|README)\.md$|^(docs|glossary|\.github\/claude|openspec\/specs|openspec\/schemas)\/.*\.md$/;
const ALL_PATHS =
  /^AGENTS\.md$|^docs\/(guides|standards)\/.*\.md$|^openspec\/config\.yaml$/;

function kindsOf(file: string): ReferenceKinds {
  return {
    links: LINKS.test(file),
    skills: false,
    paths: ALL_PATHS.test(file) ? 'all' : isAdr(file) && 'files',
  };
}

const checked = tracked.filter(
  (file) =>
    !isSkillDocument(file) && Object.values(kindsOf(file)).some(Boolean),
);
const broken = checked.flatMap((file) =>
  findBrokenReferences(
    {
      file,
      text: readFileSync(path.join(root, file), 'utf8'),
      kinds: kindsOf(file),
    },
    repository,
  ),
);
const TRIAGE_GUIDE = 'docs/guides/triage-guide.md';
const uncovered = uncoveredFiles(
  tracked,
  coveringNames(readFileSync(path.join(root, TRIAGE_GUIDE), 'utf8')),
);

if (broken.length > 0) {
  console.error(
    `${broken.length} reference(s) in docs and specs point at nothing. Fix the reference, or restore what it names:`,
  );
  for (const { file, line, reference, reason } of broken) {
    console.error(`  ${file}:${line}  ${reference}  (${reason})`);
  }
}

if (uncovered.length > 0) {
  console.error(
    `${uncovered.length} tracked file(s) match no Covers cell of the Type table in ${TRIAGE_GUIDE}, so its label check would stop on them. Name each in the Covers cell of the label that fits:`,
  );
  for (const file of uncovered) console.error(`  ${file}`);
}

if (broken.length + uncovered.length > 0) {
  process.exitCode = 1;
} else {
  console.log(
    `All references in ${checked.length} docs and specs resolve. The triage guide's Covers column matches all ${tracked.length} tracked files.`,
  );
}
