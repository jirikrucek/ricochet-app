// The checkout step of the review lens eval (docs/guides/evals-guide.md): a
// throwaway clone that holds one case's diff and nothing that gives its answer
// away. A lens has a shell there, so the clone has no remote to push to, no
// commit after the case's own, such as the later fix, and no case file.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
} from 'node:fs';
import path from 'node:path';

import { type Case, CASES_DIR } from './cases.ts';

// Today's agent setup, which a checkout carries in place of its commit's, so a
// run tests the skills as they are now on a diff from the past.
export const OVERLAY = [
  'AGENTS.md',
  'CLAUDE.md',
  '.agents/skills',
  '.claude/skills',
] as const;

// The eval's own folder, which no checkout carries: a case commit made after
// the eval has other cases' files in it.
const EVALS_DIR = 'evals';

// One identity for both commits of a checkout, so the same case and overlay
// always give the same SHAs.
const IDENTITY = {
  GIT_AUTHOR_NAME: 'Review lens eval',
  GIT_AUTHOR_EMAIL: 'eval@localhost',
  GIT_COMMITTER_NAME: 'Review lens eval',
  GIT_COMMITTER_EMAIL: 'eval@localhost',
};

// Without the variables a git hook or a calling git command sets, which would
// point these calls at another repository.
const baseEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
);

/** Runs git in a folder, and gives what it printed. */
export function git(
  cwd: string,
  args: string[],
  env: Record<string, string> = {},
) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...baseEnv, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trimEnd();
}

export type CheckoutOptions = {
  /** The repository that has the case's commits. */
  source: string;
  /** The folder whose OVERLAY paths the checkout carries. */
  overlayFrom: string;
  evalCase: Case;
  /** A new, empty folder to build the checkout in. */
  dir: string;
};

export type Checkout = {
  dir: string;
  /** The commit a lens diffs against: the case's base plus the overlay. */
  base: string;
  /** What `git log --oneline <base>..HEAD` prints. */
  commits: string;
};

// Replaces the checkout's agent setup with today's and drops the eval's
// folder, then commits whatever the index and the working tree now hold.
function commit(options: CheckoutOptions, from: string, message: string) {
  const { dir, overlayFrom } = options;
  rmSync(path.join(dir, EVALS_DIR), { recursive: true, force: true });
  for (const entry of OVERLAY) {
    rmSync(path.join(dir, entry), { recursive: true, force: true });
    const source = path.join(overlayFrom, entry);
    if (existsSync(source)) {
      cpSync(source, path.join(dir, entry), {
        recursive: true,
        verbatimSymlinks: true,
      });
    }
  }
  const date = git(dir, ['log', '-1', '--format=%aI', from]);
  git(dir, ['add', '--all', '--force']);
  git(
    dir,
    [
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=/dev/null',
      'commit',
      '--quiet',
      '--allow-empty',
      '--message',
      message,
    ],
    { ...IDENTITY, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  );
  return git(dir, ['rev-parse', 'HEAD']);
}

/**
 * Builds the checkout of one case: a new repository that fetches the case's
 * head commit and its ancestors from `source`, and adds two commits on its
 * base. The first holds the base with today's agent setup, the second the
 * head with the same setup and the planted defect, under the head's own
 * message. `git diff <base>` then shows the case's diff and none of the
 * overlay.
 */
export function createCheckout(options: CheckoutOptions): Checkout {
  const { source, evalCase, dir } = options;
  const { id, base, head, plant } = evalCase;

  git(dir, ['init', '--quiet', '--initial-branch', 'eval']);
  // By URL, so the clone gets no remote, and by SHA, so it gets no commit
  // after the head.
  git(dir, ['fetch', '--quiet', '--no-tags', source, head]);
  // It names the path of `source`, where the case files are.
  rmSync(path.join(dir, '.git', 'FETCH_HEAD'));

  try {
    git(dir, ['merge-base', '--is-ancestor', base, head]);
  } catch (error) {
    throw new Error(`Case ${id}: its base is not an ancestor of its head.`, {
      cause: error,
    });
  }
  const ownFiles = git(dir, [
    'ls-tree',
    '-r',
    '--name-only',
    head,
    '--',
    `${CASES_DIR}/${id}.json`,
    `${CASES_DIR}/${id}.patch`,
  ]);
  if (ownFiles !== '') {
    throw new Error(
      `Case ${id}: its head commit already holds ${ownFiles.split('\n').join(' and ')}, so a lens could read the expected finding from the history. Give the case another id.`,
    );
  }

  git(dir, ['checkout', '--quiet', '--detach', base]);
  const baseCommit = commit(options, base, "Add today's agent setup");

  git(dir, ['read-tree', '--reset', '-u', head]);
  if (plant !== undefined) {
    execFileSync('git', ['apply', '--whitespace=nowarn', '-'], {
      cwd: dir,
      env: baseEnv,
      input: plant,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  }
  commit(options, head, git(dir, ['log', '-1', '--format=%B', head]));

  return {
    dir,
    base: baseCommit,
    commits: git(dir, ['log', '--oneline', `${baseCommit}..HEAD`]),
  };
}

// Every file and link under a path, as lines of its relative path and content.
function entriesOf(root: string, relative: string): string[] {
  const absolute = path.join(root, relative);
  if (!existsSync(absolute)) return [];
  const stat = lstatSync(absolute);
  if (stat.isSymbolicLink()) {
    return [`${relative}\0link\0${readlinkSync(absolute)}`];
  }
  if (!stat.isDirectory()) {
    return [`${relative}\0file\0${readFileSync(absolute, 'base64')}`];
  }
  return readdirSync(absolute)
    .sort()
    .flatMap((name) => entriesOf(root, path.posix.join(relative, name)));
}

/**
 * A digest of the OVERLAY paths under `root`: it changes whenever a skill or
 * AGENTS.md does, so a run stored for one agent setup is never taken for a
 * run of another.
 */
export function overlayDigest(root: string): string {
  const hash = createHash('sha256');
  for (const entry of OVERLAY) {
    for (const line of entriesOf(root, entry)) hash.update(`${line}\n`);
  }
  return hash.digest('hex');
}
