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
  type Exception,
  type ReferenceKinds,
} from './docReferences.ts';
import {
  isSkillDocument,
  readRepositoryReferences,
  SKILLS_GUIDE,
} from './repositoryReferences.ts';
import { findRepoRoot } from './repoRoot.ts';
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
  'author',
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

if (changed.length > 0) {
  console.error(
    `${changed.length} vendored skill(s) differ from skills-lock.json or are missing. See docs/standards/harness-standard.md#editing-skills:`,
  );
  for (const name of changed) console.error(`  /${name}`);
}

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

const today = new Date().toISOString().slice(0, 10);
const { broken, stale } = applyExceptions(found, EXCEPTIONS, today);

if (broken.length > 0) {
  console.error(
    `${broken.length} reference(s) involving skills point at nothing. Fix the reference, or restore what it names:`,
  );
  for (const { file, line, reference, reason } of broken) {
    console.error(`  ${file}:${line}  ${reference}  (${reason})`);
  }
}

if (stale.length > 0) {
  if (broken.length > 0) console.error('');
  console.error(
    `${stale.length} exception(s) in checks/checkHarness.ts no longer apply. Delete each, or fix its reference:`,
  );
  for (const { exception, why } of stale) {
    console.error(`  ${exception.file}  ${exception.reference}  (${why})`);
  }
}

if (outsideViolations.length > 0) {
  if (broken.length > 0 || stale.length > 0) console.error('');
  console.error(
    `${outsideViolations.length} reference(s) in repo-local skills leave the skill's folder (docs/standards/harness-standard.md). Move the repository's part into a guide or AGENTS.md that points at the skill, or exempt the skill in OUTSIDE_REFERENCES_EXEMPT in checks/checkHarness.ts if its subject is the repository's own docs:`,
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
    `${staleExempt.length} exemption(s) in OUTSIDE_REFERENCES_EXEMPT in checks/checkHarness.ts no longer apply. Delete each:`,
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

if (notVerbFirst.length > 0) {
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
    `${notVerbFirst.length} repo-local skill name(s) don't start with a verb in SKILL_NAME_VERBS in checks/checkHarness.ts (docs/standards/harness-standard.md#naming). Rename the skill, or add its verb to the list:`,
  );
  for (const name of notVerbFirst) console.error(`  /${name}`);
}

if (
  changed.length +
    broken.length +
    stale.length +
    outsideViolations.length +
    staleExempt.length +
    guideProblems.length +
    notVerbFirst.length >
  0
) {
  process.exitCode = 1;
} else {
  console.log(
    `All ${hashes.size} vendored skills match their lockfile hashes. Skill references and repo-local folder boundaries pass (${EXCEPTIONS.length} reference exceptions and ${OUTSIDE_REFERENCES_EXEMPT.size} exempt skills), and every repo-local skill name starts with a verb. The skills guide covers all ${skillTexts.size} skills.`,
  );
}
