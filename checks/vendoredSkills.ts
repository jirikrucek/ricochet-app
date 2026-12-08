import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
} from 'node:fs';
import path from 'node:path';

type LockEntry = {
  source?: unknown;
  sourceType?: unknown;
  computedHash?: unknown;
};

export function readVendoredSkillLock(root: string) {
  const lock: unknown = JSON.parse(
    readFileSync(path.join(root, 'skills-lock.json'), 'utf8'),
  );
  if (
    !lock ||
    typeof lock !== 'object' ||
    !('skills' in lock) ||
    !lock.skills ||
    typeof lock.skills !== 'object' ||
    Array.isArray(lock.skills)
  ) {
    throw new Error('skills-lock.json has no "skills" object');
  }
  return Object.entries(lock.skills as Record<string, LockEntry>);
}

const ADR_SKILL = 'architectural-decision-records';
// Pristine contents from the ADR skill revision in skills-lock.json.
const ADR_OVERRIDES = new Map([
  ['preferences.md', 'preferences.txt'],
  ['templates/custom.md', 'custom-template.txt'],
]);
const EXCLUDED_DIRECTORIES = new Set(['.git', '__pycache__', '__pypackages__']);

type SkillFile = { name: Buffer; content: Buffer };

function linkTarget(file: string) {
  try {
    return realpathSync(file);
  } catch {
    return undefined;
  }
}

function normalizeLineEndings(content: Buffer) {
  if (content.includes(0) || !content.includes('\r\n')) return content;
  return Buffer.from(
    content.toString('latin1').replaceAll('\r\n', '\n'),
    'latin1',
  );
}

function collectFiles(
  root: string,
  directory: string,
  prefix: string,
  ancestors: ReadonlySet<string>,
  overrides: ReadonlyMap<string, string>,
): SkillFile[] {
  const resolved = realpathSync(directory);
  if (ancestors.has(resolved)) return [];
  const branch = new Set(ancestors).add(resolved);
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === 'metadata.json') return [];
    const file = path.join(directory, entry.name);
    const relative = prefix + entry.name;
    let isDirectory = entry.isDirectory();
    if (entry.isSymbolicLink()) {
      // The skills CLI skips links that are broken or resolve outside the skill.
      const target = linkTarget(file);
      if (!target || (target !== root && !target.startsWith(root + path.sep))) {
        return [];
      }
      const targetStat = statSync(target);
      isDirectory = targetStat.isDirectory();
      if (!isDirectory && !targetStat.isFile()) return [];
    } else if (!isDirectory && !entry.isFile()) {
      return [];
    }
    if (isDirectory) {
      return EXCLUDED_DIRECTORIES.has(entry.name)
        ? []
        : collectFiles(root, file, relative + '/', branch, overrides);
    }
    const pristine = entry.isFile() ? overrides.get(relative) : undefined;
    const content = readFileSync(pristine ?? file);
    return [
      {
        name: Buffer.from(relative.replaceAll('\\', '/')),
        content: normalizeLineEndings(content),
      },
    ];
  });
}

function skillFolderHash(
  directory: string,
  overrides = new Map<string, string>(),
) {
  // Match the pinned skills CLI: byte-sort paths and hash path, NUL, byte
  // length, NUL, and content for each file.
  const files = collectFiles(directory, directory, '', new Set(), overrides);
  files.sort((a, b) => Buffer.compare(a.name, b.name));
  const hash = createHash('sha256');
  for (const { name, content } of files) {
    hash
      .update(name)
      .update('\0')
      .update(String(content.length))
      .update('\0')
      .update(content);
  }
  return hash.digest('hex');
}

// Each ADR skill file that may differ, with the path of its pristine copy.
function adrOverridesIn(checkout: string) {
  const fixtures = path.join(checkout, 'checks', 'fixtures', 'adr-skill');
  return new Map(
    [...ADR_OVERRIDES].map(([file, pristine]) => [
      file,
      path.join(fixtures, pristine),
    ]),
  );
}

export function findChangedVendoredSkills(
  root: string,
  hashes: ReadonlyMap<string, string>,
): string[] {
  const checkout = realpathSync(root);
  const adrOverrides = adrOverridesIn(checkout);
  return [...hashes].flatMap(([name, computedHash]) => {
    const directory = path.join(checkout, '.agents', 'skills', name);
    try {
      if (
        !lstatSync(directory, { throwIfNoEntry: false })?.isDirectory() ||
        realpathSync(directory) !== directory
      )
        return [name];
      // The ADR skill is hashed only with its pristine copies in place, so a
      // copy that is stale for the locked revision fails here too.
      const overrides =
        name === ADR_SKILL ? adrOverrides : new Map<string, string>();
      const copiesAreFiles = [...overrides.values()].every(
        (file) =>
          lstatSync(file, { throwIfNoEntry: false })?.isFile() &&
          realpathSync(file) === file,
      );
      if (
        copiesAreFiles &&
        skillFolderHash(directory, overrides) === computedHash
      ) {
        return [];
      }
    } catch (error) {
      if (!(
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ))
        throw error;
    }
    return [name];
  });
}

// The allowed ADR skill files that match their pristine copy: the local
// customization is gone, as after `skills update` reinstalls the skill. A
// missing file or copy is left to findChangedVendoredSkills.
export function findRestoredAdrFiles(
  root: string,
  hashes: ReadonlyMap<string, string>,
): string[] {
  if (!hashes.has(ADR_SKILL)) return [];
  const checkout = realpathSync(root);
  return [...adrOverridesIn(checkout)].flatMap(([file, pristine]) => {
    const relative = `.agents/skills/${ADR_SKILL}/${file}`;
    const installed = path.join(checkout, relative);
    if (!existsSync(installed) || !existsSync(pristine)) return [];
    const [local, upstream] = [installed, pristine].map((each) =>
      normalizeLineEndings(readFileSync(each)),
    );
    return local.equals(upstream) ? [relative] : [];
  });
}
