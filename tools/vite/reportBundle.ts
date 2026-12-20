import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { findRepoRoot } from '../../checks/repoRoot.ts';
import {
  attributeBytes,
  compareLines,
  mergeBytes,
  reportLines,
  type SourceMap,
} from './bundleReport.ts';

// `npm run bundle:report`: builds the app with sourcemaps into a temporary
// folder, so dist/ stays without them, and prints how many minified bytes of
// JavaScript each package adds to the build, largest first. It covers every
// chunk, route chunks included, not only the first-load JavaScript that
// `npm run bundle:check` measures.
//
// `npm run bundle:report -- --against <ref>` builds <ref> too, in a temporary
// git worktree, and prints each package's bytes in <ref>, in the current tree,
// and the difference. The worktree gets the checkout's `.env*` files and its
// dependencies, so only the tracked code differs between the two builds. It is
// removed afterwards, also when a build fails, and the checkout's tracked
// files, index and stash are not touched. Name a ref you trust: the build runs its
// `vite.config.ts` and plugins, with the copied `.env*` files at hand.

const root = findRepoRoot(import.meta.dirname);

/** The minified bytes of the JavaScript that building `tree` writes, by package. */
function measure(tree: string): Map<string, number> {
  const out = mkdtempSync(path.join(tmpdir(), 'bundle-report-'));
  try {
    // Vite writes its errors to stderr.
    execFileSync(
      path.join(tree, 'node_modules', '.bin', 'vite'),
      ['build', '--sourcemap', '--outDir', out, '--emptyOutDir'],
      { cwd: tree, stdio: ['ignore', 'ignore', 'inherit'] },
    );

    const chunks = readdirSync(out, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.js'))
      .map((file) => path.join(out, file));
    if (chunks.length === 0) {
      throw new Error(
        'The build wrote no JavaScript, so nothing was measured.',
      );
    }

    // A chunk with no sourcemap, such as the bundler's runtime, is all unmapped.
    return mergeBytes(
      chunks.map((chunk) =>
        attributeBytes(
          readFileSync(chunk, 'utf8'),
          existsSync(`${chunk}.map`)
            ? (JSON.parse(readFileSync(`${chunk}.map`, 'utf8')) as SourceMap)
            : { sources: [], mappings: '' },
        ),
      ),
    );
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

function git(...args: string[]): string {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim();
}

/** The commit that `ref` names, or undefined when it names none. */
function commitOf(ref: string): string | undefined {
  try {
    return execFileSync(
      'git',
      ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
  } catch {
    return undefined;
  }
}

/**
 * The bytes by package of the build of commit `sha`, made in a temporary
 * worktree that is removed afterwards. The worktree has what git ignores and
 * the build reads, which the checkout has and a fresh worktree lacks: the
 * `.env*` files, whose `VITE_*` values the build inlines, and the
 * dependencies, linked from the checkout when its lockfile is the same, else
 * installed from the worktree's own.
 */
function measureCommit(sha: string): Map<string, number> {
  const parent = mkdtempSync(path.join(tmpdir(), 'bundle-base-'));
  const tree = path.join(parent, 'tree');
  const modules = path.join(tree, 'node_modules');
  let added = false;
  const remove = () => {
    // Unlink node_modules first: it may be a link to the checkout's, which
    // must outlive the worktree.
    rmSync(modules, { recursive: true, force: true });
    if (added) {
      try {
        git('worktree', 'remove', '--force', tree);
      } catch {
        // The folder goes below, and `prune` forgets the worktree.
      }
    }
    rmSync(parent, { recursive: true, force: true });
    try {
      git('worktree', 'prune');
    } catch {
      // Cleanup must not hide the error that ended the run.
    }
  };
  // The builds are synchronous, so no handler runs while one does. Having one
  // keeps Node from killing the process at once on Ctrl-C: the build, in the
  // same process group, ends, its error is thrown, and `finally` cleans up.
  const keepAlive = () => {};
  process.on('SIGINT', keepAlive);
  process.on('SIGTERM', keepAlive);

  try {
    git('worktree', 'add', '--detach', '--quiet', tree, sha);
    added = true;

    for (const entry of readdirSync(root, { withFileTypes: true })) {
      if (
        /^\.env(\..+)?$/.test(entry.name) &&
        entry.name !== '.env.example' &&
        // statSync follows a link, so a linked secrets file is copied too.
        statSync(path.join(root, entry.name)).isFile()
      ) {
        // Unlink first, so a link the ref tracks at this path is replaced,
        // not written through.
        const copy = path.join(tree, entry.name);
        rmSync(copy, { force: true });
        copyFileSync(path.join(root, entry.name), copy);
      }
    }

    const lockfile = (dir: string) =>
      readFileSync(path.join(dir, 'package-lock.json'), 'utf8');
    if (lockfile(tree) === lockfile(root)) {
      symlinkSync(path.join(root, 'node_modules'), modules, 'dir');
    } else {
      console.error(
        `The lockfile of ${sha.slice(0, 7)} differs from the current one: installing its dependencies.`,
      );
      execFileSync('npm', ['ci', '--ignore-scripts'], {
        cwd: tree,
        stdio: ['ignore', 'ignore', 'inherit'],
      });
    }
    return measure(tree);
  } finally {
    process.off('SIGINT', keepAlive);
    process.off('SIGTERM', keepAlive);
    remove();
  }
}

function against(): string | undefined {
  try {
    const { values } = parseArgs({
      options: { against: { type: 'string' } },
      allowPositionals: false,
    });
    if (values.against?.startsWith('-')) {
      throw new Error(`--against needs a git ref, not ${values.against}.`);
    }
    return values.against;
  } catch (error) {
    console.error(
      `${error instanceof Error ? error.message : String(error)}\nUsage: npm run bundle:report [-- --against <ref>]`,
    );
    return process.exit(1);
  }
}

const ref = against();
if (ref === undefined) {
  console.log('Minified JavaScript of the build, in bytes, by package:');
  for (const line of reportLines(measure(root))) console.log(`  ${line}`);
} else {
  const sha = commitOf(ref);
  if (sha === undefined) {
    console.error(`${ref} names no commit: fetch it, or name another ref.`);
    process.exit(1);
  }
  const base = measureCommit(sha);
  const current = measure(root);
  console.log(
    `Minified JavaScript of the build, in bytes, by package: ${ref} (${sha.slice(0, 7)}) against the current tree:`,
  );
  for (const line of compareLines(base, current)) console.log(`  ${line}`);
}
