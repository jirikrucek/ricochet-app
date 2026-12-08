import { createHash } from 'node:crypto';
import {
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

export function findChangedVendoredSkills(
  root: string,
  hashes: ReadonlyMap<string, string>,
): string[] {
  const checkout = realpathSync(root);
  const adrFixtures = path.join(checkout, 'checks', 'fixtures', 'adr-skill');
  const adrOverrides = new Map(
    [...ADR_OVERRIDES].map(([file, pristine]) => [
      file,
      path.join(adrFixtures, pristine),
    ]),
  );
  return [...hashes].flatMap(([name, computedHash]) => {
    const directory = path.join(checkout, '.agents', 'skills', name);
    try {
      if (
        !lstatSync(directory, { throwIfNoEntry: false })?.isDirectory() ||
        realpathSync(directory) !== directory
      )
        return [name];
      if (skillFolderHash(directory) === computedHash) return [];
      if (
        name === ADR_SKILL &&
        [...adrOverrides.values()].every(
          (file) =>
            lstatSync(file, { throwIfNoEntry: false })?.isFile() &&
            realpathSync(file) === file,
        ) &&
        skillFolderHash(directory, adrOverrides) === computedHash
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
