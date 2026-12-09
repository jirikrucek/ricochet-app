import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

import { headingAnchors } from './docReferences.ts';

export const SKILLS_GUIDE = 'docs/guides/skills-guide.md';

export const isSkillDocument = (file: string) =>
  file === SKILLS_GUIDE || /^\.agents\/skills\/.*\.md$/.test(file);

export function readRepositoryReferences(root: string) {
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
      trackedFolders.has(
        normalized.endsWith('/') ? normalized : `${normalized}/`,
      )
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

  // On disk and stageable: git lists it as untracked and not ignored, so the
  // author only has to `git add` it. A path inside `.git/` or outside the
  // repository is never listed.
  function untracked(relativePath: string) {
    try {
      // Silent: for a path outside the repository git prints a fatal error.
      return (
        execFileSync(
          'git',
          [
            '--literal-pathspecs',
            '-C',
            root,
            'ls-files',
            '--others',
            '--exclude-standard',
            '-z',
            '--',
            relativePath,
          ],
          {
            encoding: 'utf8',
            maxBuffer: 64 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'ignore'],
          },
        ) !== ''
      );
    } catch {
      return false;
    }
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
    untracked,
    anchors,
    skills: new Set(
      tracked.flatMap(
        (file) =>
          file.match(/^\.agents\/skills\/([^/.][^/]*)\/SKILL\.md$/)?.[1] ?? [],
      ),
    ),
  };

  return { tracked, trackedPaths, repository };
}
