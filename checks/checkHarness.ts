import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  applyExceptions,
  findBrokenReferences,
  findOutsideReferences,
  repoLocalSkills,
  skillOf,
  skillsNotVerbFirst,
  staleExemptions,
  type BrokenReference,
  type Exception,
  type ReferenceKinds,
} from './docReferences.ts';
import {
  isSkillDocument,
  readRepositoryReferences,
  SKILLS_GUIDE,
} from './repositoryReferences.ts';
import { findRepoRoot } from './repoRoot.ts';
import { findOverlongCells } from './rulesTable.ts';
import { findSkillLinkProblems, readSkillLinks } from './skillSymlinks.ts';
import { findSkillsGuideProblems } from './skillsGuide.ts';
import {
  findChangedVendoredSkills,
  readVendoredSkillLock,
} from './vendoredSkills.ts';

// Broken references in vendored skills, which `skills update` overwrites,
// so they can't be fixed in place. Each names a skill of the upstream
// collection that isn't installed here.
const EXCEPTIONS: Exception[] = [
  {
    file: '.agents/skills/tdd/SKILL.md',
    reference: '`code-review` skill',
    reason:
      'mattpocock/skills names its own code-review skill; here /code-review-and-quality and /assess-code-health cover review',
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
    'audit-harness',
    'audits AGENTS.md, CLAUDE.md, the skills and .claude/settings.json for token cost and structure',
  ],
  [
    'sync-skills-guide',
    'syncs docs/guides/skills-guide.md with the installed skills, by the rule in docs/standards/harness-standard.md',
  ],
  [
    'validate-docs',
    'validates docs/adr/, docs/guides/ and docs/standards/ against AGENTS.md and glossary/',
  ],
]);

// The verbs a repo-local skill's name may start with: docs/standards/harness-standard.md#naming.
const SKILL_NAME_VERBS: ReadonlySet<string> = new Set([
  'assess',
  'audit',
  'find',
  'pin',
  'sync',
  'validate',
  'write',
]);

const root = path.resolve(process.argv[2] ?? findRepoRoot(import.meta.dirname));
const { tracked, trackedPaths, repository } = readRepositoryReferences(root);
const locked = readVendoredSkillLock(root).map(([name, entry]) => {
  if (!/^[\w][\w.-]*$/.test(name)) {
    throw new Error(
      `skills-lock.json: invalid skill name ${JSON.stringify(name)}`,
    );
  }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error(`skills-lock.json: invalid entry for ${name}`);
  }
  const { source, sourceType, computedHash } = entry;
  if (
    typeof computedHash !== 'string' ||
    !/^[a-f0-9]{64}$/.test(computedHash)
  ) {
    throw new Error(`skills-lock.json: ${name} has no valid "computedHash"`);
  }
  if (typeof source !== 'string' || sourceType !== 'github') {
    throw new Error(`skills-lock.json: ${name} has no GitHub "source"`);
  }
  return { name, source, computedHash };
});
const sources = new Map(locked.map(({ name, source }) => [name, source]));
const hashes = new Map(
  locked.map(({ name, computedHash }) => [name, computedHash]),
);
const changed = findChangedVendoredSkills(root, hashes);

function referenceLine({ file, line, reference, reason }: BrokenReference) {
  return `  ${file}:${line}  ${reference}  (${reason})`;
}

// Prints one kind of problem under its header, a blank line after any earlier
// kind, and fails the check. It prints nothing for an empty list.
let printed = false;
function report(header: string, lines: string[]) {
  if (lines.length === 0) return;
  if (printed) console.error('');
  console.error(header);
  for (const line of lines) console.error(line);
  printed = true;
  process.exitCode = 1;
}

report(
  `${changed.length} vendored skill(s) differ from skills-lock.json or are missing. See docs/standards/harness-standard.md#editing-skills:`,
  changed.map((name) => `  /${name}`),
);

const SKILL_NAMES =
  /^AGENTS\.md$|^(\.agents\/skills|docs\/guides|docs\/standards|openspec\/schemas)\/.*\.(md|ya?ml)$|^openspec\/config\.yaml$/;

function kindsOf(file: string): ReferenceKinds {
  return {
    links: isSkillDocument(file),
    skills: SKILL_NAMES.test(file),
    paths: file === SKILLS_GUIDE ? 'all' : isSkillDocument(file) && 'files',
  };
}

const checked = tracked.filter((file) =>
  Object.values(kindsOf(file)).some(Boolean),
);
// Skill file references also have to resolve where Claude Code reads them.
function claudeCopyOf(file: string) {
  const skill = skillOf(file);
  return skill && trackedPaths.has(`.claude/skills/${skill}`)
    ? file.replace(/^\.agents\//, '.claude/')
    : undefined;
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

const notVerbFirst = skillsNotVerbFirst(localSkills, SKILL_NAME_VERBS);

const guideProblems = findSkillsGuideProblems(
  readFileSync(path.join(root, SKILLS_GUIDE), 'utf8'),
  { texts: skillTexts, sources, local: localSkills },
);

const linkProblems = findSkillLinkProblems(
  repository.skills,
  readSkillLinks(root),
);

const today = new Date().toISOString().slice(0, 10);
const { broken, stale } = applyExceptions(found, EXCEPTIONS, today);

report(
  `${broken.length} reference(s) involving skills point at nothing. Fix the reference, or restore what it names:`,
  broken.map(referenceLine),
);

report(
  `${stale.length} exception(s) in checks/checkHarness.ts no longer apply. Delete each, or fix its reference:`,
  stale.map(
    ({ exception, why }) =>
      `  ${exception.file}  ${exception.reference}  (${why})`,
  ),
);

report(
  `${outsideViolations.length} reference(s) in repo-local skills leave the skill's folder (docs/standards/harness-standard.md). Move the repository's part into a guide or AGENTS.md that points at the skill, or exempt the skill in OUTSIDE_REFERENCES_EXEMPT in checks/checkHarness.ts if its subject is the repository's own docs:`,
  outsideViolations.map(referenceLine),
);

report(
  `${staleExempt.length} exemption(s) in OUTSIDE_REFERENCES_EXEMPT in checks/checkHarness.ts no longer apply. Delete each:`,
  staleExempt.map(({ skill, why }) => `  ${skill}  (${why})`),
);

report(
  `${guideProblems.length} problem(s) in ${SKILLS_GUIDE} (docs/standards/harness-standard.md). Update the guide:`,
  guideProblems.map(
    ({ line, problem }) =>
      `  ${SKILLS_GUIDE}${line ? `:${line}` : ''}  ${problem}`,
  ),
);

report(
  `${notVerbFirst.length} repo-local skill name(s) don't start with a verb in SKILL_NAME_VERBS in checks/checkHarness.ts (docs/standards/harness-standard.md#naming). Rename the skill, or add its verb to the list:`,
  notVerbFirst.map((name) => `  /${name}`),
);

report(
  `${linkProblems.length} problem(s) with the .claude/skills symlinks, which is how Claude Code finds each skill (docs/standards/harness-standard.md#enforcement). Fix the symlink:`,
  linkProblems.map(({ name, problem }) => `  /${name}  ${problem}`),
);

const overlongCells = findOverlongCells(
  readFileSync(path.join(root, 'AGENTS.md'), 'utf8'),
);

report(
  `${overlongCells.length} cell(s) of the AGENTS.md Rules table run over their word budget in RULE_CELL_BUDGET in checks/rulesTable.ts. Shorten the cell, and point to the guide, standard or check that holds the detail rather than restating it:`,
  overlongCells.map(
    ({ line, rule, column, words, budget }) =>
      `  AGENTS.md:${line}  ${column}: ${words} words, budget ${budget}  (${rule} …)`,
  ),
);

if (!printed) {
  console.log(
    `All ${hashes.size} vendored skills match their lockfile hashes. Skill references and repo-local folder boundaries pass (${EXCEPTIONS.length} reference exceptions and ${OUTSIDE_REFERENCES_EXEMPT.size} exempt skills), every repo-local skill name starts with a verb, and every skill has its .claude/skills symlink. Every Rules table cell in AGENTS.md is within its word budget. The skills guide covers all ${skillTexts.size} skills.`,
  );
}
