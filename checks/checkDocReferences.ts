import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  findBrokenReferences,
  isAdr,
  repoLocalSkills,
  type ReferenceKinds,
} from './docReferences.ts';
import {
  exceptionsIn,
  findCopiedPassages,
  isCheckedDoc,
  MIN_WORDS,
} from './duplicatePassages.ts';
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

// Copied passages: docs of the working tree against the docs at the base,
// the merge base of HEAD with BASE_REF (default main, preferring origin/main
// when it exists), as checkConventions.ts finds it.
const git = (...args: string[]) =>
  execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
const gitOk = (...args: string[]) => {
  try {
    git(...args);
    return true;
  } catch {
    return false;
  }
};
const baseName = process.env.BASE_REF || 'main';
const baseRef = gitOk('rev-parse', '--verify', '--quiet', `origin/${baseName}`)
  ? `origin/${baseName}`
  : baseName;
let base: string;
try {
  base = git('merge-base', 'HEAD', baseRef).trim();
} catch {
  console.error(
    `No merge base of HEAD with ${baseRef}, so copied passages can't be told from old ones. Fetch it (git fetch origin ${baseName}), or name the base branch in BASE_REF.`,
  );
  process.exit(1);
}

// The checked docs at a revision, or in the working tree without one.
function docsAt(revision?: string): Map<string, string> {
  const files = revision
    ? git('ls-tree', '-r', '-z', '--name-only', revision)
        .split('\0')
        .filter(Boolean)
    : tracked;
  const read = (file: string) =>
    revision
      ? git('show', `${revision}:${file}`)
      : readFileSync(path.join(root, file), 'utf8');
  const fileSet = new Set(files);
  let lockfile = '{}';
  if (fileSet.has('skills-lock.json')) lockfile = read('skills-lock.json');
  const vendored = new Set(
    Object.keys(
      (JSON.parse(lockfile) as { skills?: Record<string, unknown> }).skills ??
        {},
    ),
  );
  const skillTexts = new Map(
    files.flatMap((file) => {
      const name = /^\.agents\/skills\/([^/]+)\/SKILL\.md$/.exec(file)?.[1];
      return name ? [[name, read(file)] as const] : [];
    }),
  );
  const localSkills = repoLocalSkills(skillTexts, vendored);
  return new Map(
    files
      .filter((file) => isCheckedDoc(file, localSkills))
      .map((file) => [file, read(file)]),
  );
}

const headDocs = docsAt();
const today = new Date().toISOString().slice(0, 10);
const markers = [...headDocs].map(([file, text]) =>
  exceptionsIn(file, text, today),
);
const exceptionProblems = markers.flatMap(({ problems }) => problems);
const copied = findCopiedPassages(
  headDocs,
  docsAt(base),
  markers.flatMap(({ exceptions }) => exceptions),
);

if (copied.length > 0) {
  console.error(
    `${copied.length} passage(s) of ${MIN_WORDS} or more words are copied between docs since ${base.slice(0, 7)} (${baseRef}). State each fact in one place and point to it from the other (AGENTS.md Rules). For text two skills share, make it a skill both name, as /pin-fixed-point is. To keep a copy, mark a line of it with <!-- duplicate-ok: <reason>; expires YYYY-MM-DD; approved-by <name> -->, approved by a human:`,
  );
  for (const { file, firstLine, lastLine, alsoIn, text } of copied) {
    const words = text.split(' ');
    const shown =
      words.length > 20 ? `${words.slice(0, 20).join(' ')} …` : text;
    console.error(
      `  ${file}:${firstLine}-${lastLine}  also in ${alsoIn.join(', ')}\n    "${shown}"`,
    );
  }
}

if (exceptionProblems.length > 0) {
  console.error(
    `${exceptionProblems.length} duplicate-ok exception(s) don't hold. Remove the copy, or renew the exception with a human's approval:`,
  );
  for (const { file, line, reason } of exceptionProblems) {
    console.error(`  ${file}:${line}  ${reason}`);
  }
}

if (
  broken.length + uncovered.length + copied.length + exceptionProblems.length >
  0
) {
  process.exitCode = 1;
} else {
  console.log(
    `All references in ${checked.length} docs and specs resolve. The triage guide's Covers column matches all ${tracked.length} tracked files. No passage is copied between the ${headDocs.size} checked docs since ${base.slice(0, 7)}.`,
  );
}
