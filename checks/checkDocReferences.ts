import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

import {
  applyExceptions,
  findBrokenReferences,
  findOutsideReferences,
  headingAnchors,
  isAdr,
  repoLocalSkills,
  skillOf,
  staleExemptions,
  type Exception,
  type ReferenceKinds,
} from './docReferences.ts';
import { findRepoRoot } from './repoRoot.ts';
import { findSkillsGuideProblems } from './skillsGuide.ts';
import { coveringNames, uncoveredFiles } from './triageCovers.ts';
import {
  findChangedVendoredSkills,
  type LockedSkill,
} from './vendoredSkills.ts';

// Fails when a doc, skill or spec references a file, folder or skill that
// doesn't exist. Checks the tracked files of the repository at the given
// root (default: this checkout), so it can also run against an old commit
// checked out elsewhere. The vendored ADR skill override uses the pristine
// fixtures from the checkout being checked.
//
// Each kind of reference is checked only where it can't be a false alarm:
// links everywhere (a link to another Markdown file also has its #anchor
// checked); skills in the harness (AGENTS.md, skills, guides,
// standards, OpenSpec config), not in specs and ADRs, which name app routes
// as /players; backticked paths in the docs that describe the repository as
// it is now; only file paths in skills and ADRs, which name example or
// historical folders. Retired roots are checked regardless of extension.
//
// It also fails when a repo-local skill links or names a path outside its
// own folder (docs/standards/harness-standard.md), unless the skill is
// exempt below, and when the skills guide leaves out a skill or states a
// wrong Started by or Origin (see skillsGuide.ts), and when a tracked file
// matches no Covers cell of the triage guide (see triageCovers.ts).

const root = path.resolve(process.argv[2] ?? findRepoRoot(import.meta.dirname));

const LINKS =
  /^(AGENTS|CLAUDE|DESIGN|README)\.md$|^(docs|glossary|\.agents\/skills|\.github\/claude|openspec\/specs|openspec\/schemas)\/.*\.md$/;
const SKILLS =
  /^AGENTS\.md$|^(\.agents\/skills|docs\/guides|docs\/standards|openspec\/schemas)\/.*\.(md|ya?ml)$|^openspec\/config\.yaml$/;
const ALL_PATHS =
  /^AGENTS\.md$|^docs\/(guides|standards)\/.*\.md$|^openspec\/config\.yaml$/;
const FILE_PATHS = /^\.agents\/skills\/.*\.md$/;

function kindsOf(file: string): ReferenceKinds {
  return {
    links: LINKS.test(file),
    skills: SKILLS.test(file),
    paths: ALL_PATHS.test(file)
      ? 'all'
      : (FILE_PATHS.test(file) || isAdr(file)) && 'files',
  };
}

// Broken references in vendored skills, which `skills update` overwrites,
// so they can't be fixed in place. Each names a skill of the upstream
// collection that isn't installed here.
const EXCEPTIONS: Exception[] = [
  {
    file: '.agents/skills/tdd/SKILL.md',
    reference: '`code-review` skill',
    reason:
      'mattpocock/skills names its own code-review skill; here /code-review-and-quality and /code-health cover review',
    expires: '2027-02-18',
    approvedBy: 'jirikrucek (2026-11-18)',
  },
  {
    file: '.agents/skills/observability-and-instrumentation/SKILL.md',
    reference: '`debugging-and-error-recovery` skill',
    reason:
      'addyosmani/agent-skills names its own debugging skill; here /diagnosing-bugs covers it',
    expires: '2027-02-18',
    approvedBy: 'jirikrucek (2026-11-18)',
  },
  {
    file: '.agents/skills/security-and-hardening/SKILL.md',
    reference: '`debugging-and-error-recovery` skill',
    reason:
      'addyosmani/agent-skills names its own debugging skill; here /diagnosing-bugs covers it',
    expires: '2027-02-18',
    approvedBy: 'jirikrucek (2026-11-18)',
  },
];

// Repo-local skills whose subject is this repository's own docs, so they
// name them: the harness standard's exemption.
const OUTSIDE_REFERENCES_EXEMPT: ReadonlyMap<string, string> = new Map([
  [
    'standards-and-adrs-audit',
    'audits the code against docs/standards/ and the accepted ADRs',
  ],
  [
    'sync-skills-guide',
    'syncs docs/guides/skills-guide.md with the installed skills, by the rule in docs/standards/harness-standard.md',
  ],
  ['validate-adrs', 'validates the ADRs in docs/adr/ against AGENTS.md'],
  ['validate-guides', 'validates the guides in docs/guides/ against AGENTS.md'],
  [
    'validate-standards',
    'validates the standards in docs/standards/ against AGENTS.md',
  ],
]);

const git = (...args: string[]) =>
  execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

const tracked = git('ls-files', '-z').split('\0').filter(Boolean);
const trackedPaths = new Set(tracked);
const trackedFolders = new Set(
  tracked.flatMap((file) =>
    file
      .split('/')
      .slice(0, -1)
      .map((_, index, parts) => `${parts.slice(0, index + 1).join('/')}/`),
  ),
);

function isTracked(relativePath: string) {
  const normalized = path.posix.normalize(relativePath);
  return (
    trackedPaths.has(normalized.replace(/\/$/, '')) ||
    trackedFolders.has(normalized.endsWith('/') ? normalized : `${normalized}/`)
  );
}

// A gitignored path, such as the generated src/routeTree.gen.ts or the local
// supabase/data/, counts as existing: a fresh checkout doesn't have it yet.
function isIgnored(relativePath: string) {
  try {
    // Silent: for a path outside the repository git prints a fatal error.
    execFileSync(
      'git',
      ['-C', root, 'check-ignore', '-q', '--no-index', '--', relativePath],
      { stdio: 'ignore' },
    );
    return true;
  } catch {
    return false;
  }
}

// Decided from git, not from the files on disk, so a file that is only on
// this machine doesn't pass here and fail in CI. A path through a symlink,
// such as .claude/skills/, counts when its target is tracked.
function exists(relativePath: string) {
  if (isTracked(relativePath)) return true;
  const absolute = path.join(root, relativePath);
  if (existsSync(absolute)) {
    const target = path.relative(root, realpathSync(absolute));
    if (isTracked(target.split(path.sep).join('/'))) return true;
  }
  return isIgnored(relativePath);
}

const anchorsOf = new Map<string, ReadonlySet<string>>();

// Read from the working tree, after `exists` has decided the file is there:
// a heading edited and not yet committed counts here. A path that isn't
// Markdown or isn't on disk has none.
function anchors(relativePath: string) {
  if (!relativePath.endsWith('.md')) return undefined;
  const cached = anchorsOf.get(relativePath);
  if (cached) return cached;
  const absolute = path.join(root, relativePath);
  if (!existsSync(absolute) || statSync(absolute).isDirectory()) {
    return undefined;
  }
  const found = headingAnchors(readFileSync(absolute, 'utf8'));
  anchorsOf.set(relativePath, found);
  return found;
}

const repository = {
  exists,
  anchors,
  skills: new Set(
    tracked.flatMap(
      (file) =>
        file.match(/^\.agents\/skills\/([^/.][^/]*)\/SKILL\.md$/)?.[1] ?? [],
    ),
  ),
};

const checked = tracked.filter((file) =>
  Object.values(kindsOf(file)).some(Boolean),
);
// Claude Code reads a skill from its .claude/skills/<name> symlink, so a
// relative path in it resolves from there too, as GitHub Copilot's
// .agents/skills/<name> does: check a skill's links and paths from both.
function claudeCopyOf(file: string) {
  const skill = skillOf(file);
  return skill && trackedPaths.has(`.claude/skills/${skill}`)
    ? file.replace(/^\.agents\//, '.claude/')
    : undefined;
}

function vendoredSkills(): Map<string, LockedSkill> {
  const lock: unknown = JSON.parse(
    readFileSync(path.join(root, 'skills-lock.json'), 'utf8'),
  );
  const skills =
    lock && typeof lock === 'object' && 'skills' in lock ? lock.skills : null;
  if (!skills || typeof skills !== 'object') {
    throw new Error('skills-lock.json has no "skills" object');
  }
  const entries = Object.entries(
    skills as Record<string, Partial<LockedSkill>>,
  );
  return new Map(
    entries.map(([name, { source, sourceType, computedHash }]) => {
      if (!/^[\w][\w.-]*$/.test(name)) {
        throw new Error(
          `skills-lock.json: invalid skill name ${JSON.stringify(name)}`,
        );
      }
      if (typeof source !== 'string' || sourceType !== 'github') {
        throw new Error(`skills-lock.json: ${name} has no GitHub "source"`);
      }
      if (
        typeof computedHash !== 'string' ||
        !/^[a-f0-9]{64}$/.test(computedHash)
      ) {
        throw new Error(
          `skills-lock.json: ${name} has no valid "computedHash"`,
        );
      }
      return [name, { source, sourceType, computedHash }];
    }),
  );
}

const vendored = vendoredSkills();
const sources = new Map(
  [...vendored].map(([name, { source }]) => [name, source]),
);
const changedVendoredSkills = findChangedVendoredSkills(root, vendored);

if (changedVendoredSkills.length > 0) {
  console.error(
    `${changedVendoredSkills.length} vendored skill(s) differ from skills-lock.json or are missing. See docs/standards/harness-standard.md#editing-skills:`,
  );
  for (const name of changedVendoredSkills) console.error(`  /${name}`);
  console.error('');
}

const found = checked.flatMap((file) => {
  const text = readFileSync(path.join(root, file), 'utf8');
  const kinds = kindsOf(file);
  const claudeCopy = claudeCopyOf(file);
  return [
    ...findBrokenReferences({ file, text, kinds }, repository),
    ...(claudeCopy
      ? findBrokenReferences(
          { file: claudeCopy, text, kinds: { ...kinds, skills: false } },
          repository,
        )
          // Only what resolves differently from .claude/: relative paths.
          .filter(({ resolved }) => resolved?.startsWith('.claude/'))
          .map((reference) => ({
            ...reference,
            file,
            reason: `${reference.reason}, where Claude Code reads it`,
          }))
      : []),
  ];
});

const skillTexts = new Map(
  [...repository.skills].map((name) => [
    name,
    readFileSync(path.join(root, `.agents/skills/${name}/SKILL.md`), 'utf8'),
  ]),
);
const localSkills = repoLocalSkills(skillTexts, new Set(sources.keys()));
const outside = tracked
  .filter((file) => {
    const skill = skillOf(file);
    return file.endsWith('.md') && skill && localSkills.has(skill);
  })
  .flatMap((file) =>
    findOutsideReferences(
      { file, text: readFileSync(path.join(root, file), 'utf8') },
      repository,
    ),
  );
const outsideViolations = outside.filter(({ file }) => {
  const skill = skillOf(file);
  return !(skill && OUTSIDE_REFERENCES_EXEMPT.has(skill));
});
const staleExempt = staleExemptions(
  OUTSIDE_REFERENCES_EXEMPT.keys(),
  localSkills,
  outside,
);

const SKILLS_GUIDE = 'docs/guides/skills-guide.md';
const guideProblems = findSkillsGuideProblems(
  readFileSync(path.join(root, SKILLS_GUIDE), 'utf8'),
  { texts: skillTexts, sources, local: localSkills },
);

const TRIAGE_GUIDE = 'docs/guides/triage-guide.md';
const uncovered = uncoveredFiles(
  tracked,
  coveringNames(readFileSync(path.join(root, TRIAGE_GUIDE), 'utf8')),
);

const today = new Date().toISOString().slice(0, 10);
const { broken, stale } = applyExceptions(found, EXCEPTIONS, today);

if (broken.length > 0) {
  console.error(
    `${broken.length} reference(s) in ${checked.length} docs, skills and specs point at nothing. Fix the reference, or restore what it names:`,
  );
  for (const { file, line, reference, reason } of broken) {
    console.error(`  ${file}:${line}  ${reference}  (${reason})`);
  }
}

if (stale.length > 0) {
  if (broken.length > 0) console.error('');
  console.error(
    `${stale.length} exception(s) in checks/checkDocReferences.ts no longer apply. Delete each, or fix its reference:`,
  );
  for (const { exception, why } of stale) {
    console.error(`  ${exception.file}  ${exception.reference}  (${why})`);
  }
}

if (outsideViolations.length > 0) {
  if (broken.length > 0 || stale.length > 0) console.error('');
  console.error(
    `${outsideViolations.length} reference(s) in repo-local skills leave the skill's folder (docs/standards/harness-standard.md). Move the repository's part into a guide or AGENTS.md that points at the skill, or exempt the skill in OUTSIDE_REFERENCES_EXEMPT in checks/checkDocReferences.ts if its subject is the repository's own docs:`,
  );
  for (const { file, line, reference, reason } of outsideViolations) {
    console.error(`  ${file}:${line}  ${reference}  (${reason})`);
  }
}

if (staleExempt.length > 0) {
  if (broken.length + stale.length + outsideViolations.length > 0) {
    console.error('');
  }
  console.error(
    `${staleExempt.length} exemption(s) in OUTSIDE_REFERENCES_EXEMPT in checks/checkDocReferences.ts no longer apply. Delete each:`,
  );
  for (const { skill, why } of staleExempt) {
    console.error(`  ${skill}  (${why})`);
  }
}

if (guideProblems.length > 0) {
  if (
    broken.length +
      stale.length +
      outsideViolations.length +
      staleExempt.length >
    0
  ) {
    console.error('');
  }
  console.error(
    `${guideProblems.length} problem(s) in ${SKILLS_GUIDE} (docs/standards/harness-standard.md). Update the guide:`,
  );
  for (const { line, problem } of guideProblems) {
    console.error(`  ${SKILLS_GUIDE}${line ? `:${line}` : ''}  ${problem}`);
  }
}

if (uncovered.length > 0) {
  if (
    broken.length +
      stale.length +
      outsideViolations.length +
      staleExempt.length +
      guideProblems.length >
    0
  ) {
    console.error('');
  }
  console.error(
    `${uncovered.length} tracked file(s) match no Covers cell of the Type table in ${TRIAGE_GUIDE}, so its label check would stop on them. Name each in the Covers cell of the label that fits:`,
  );
  for (const file of uncovered) console.error(`  ${file}`);
}

if (
  broken.length +
    stale.length +
    outsideViolations.length +
    staleExempt.length +
    guideProblems.length +
    changedVendoredSkills.length +
    uncovered.length >
  0
) {
  process.exit(1);
}

const checkedSkills = [...localSkills].filter(
  (skill) => !OUTSIDE_REFERENCES_EXEMPT.has(skill),
);
console.log(
  `All references in ${checked.length} docs, skills and specs resolve (${EXCEPTIONS.length} allowed by an exception), and ${checkedSkills.length} repo-local skills reference nothing outside their folder (${OUTSIDE_REFERENCES_EXEMPT.size} exempt). All ${vendored.size} vendored skills match their lockfile hashes within the harness standard's exceptions. The skills guide covers all ${skillTexts.size} skills, and the triage guide's Covers column all ${tracked.length} tracked files.`,
);
