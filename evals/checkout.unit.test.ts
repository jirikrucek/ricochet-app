import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { Case } from './cases';
import { createCheckout, overlayDigest } from './checkout';

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function tempDir(name: string) {
  const dir = mkdtempSync(path.join(tmpdir(), `eval-${name}-`));
  tempDirs.push(dir);
  return dir;
}

const env = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
  ),
  GIT_AUTHOR_NAME: 'A Player',
  GIT_AUTHOR_EMAIL: 'player@localhost',
  GIT_COMMITTER_NAME: 'A Player',
  GIT_COMMITTER_EMAIL: 'player@localhost',
  // Fixed, so two builds of the source repository give the same commits.
  GIT_AUTHOR_DATE: '2026-01-05T10:00:00Z',
  GIT_COMMITTER_DATE: '2026-01-05T10:00:00Z',
};

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

function write(root: string, file: string, text: string) {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  writeFileSync(path.join(root, file), text);
}

function commitAll(root: string, message: string) {
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--message', message);
  return git(root, 'rev-parse', 'HEAD');
}

const CASE_FILE = 'evals/cases/last-page.json';
const pageSize = 'export const pageSize = 25;\n';
const lastPage = `${pageSize}export const lastPage = (count: number) => Math.ceil(count / pageSize);\n`;

/**
 * A repository like this one in small: a base commit, a head commit that adds
 * a function, and a later commit that fixes it and adds the eval.
 */
function sourceRepo() {
  const root = tempDir('source');
  git(root, 'init', '--quiet', '--initial-branch', 'main');
  write(root, 'AGENTS.md', 'The agent setup of the past.\n');
  write(root, '.agents/skills/quality/SKILL.md', 'An old skill.\n');
  write(root, '.agents/skills/retired/SKILL.md', 'A skill since removed.\n');
  write(root, 'evals/cases/other.json', '{"expected": "of another case"}\n');
  write(root, 'src/page.ts', pageSize);
  const base = commitAll(root, 'feat: set the page size');
  write(root, 'src/page.ts', lastPage);
  const head = commitAll(root, 'feat: count the pages');
  write(root, 'src/page.ts', lastPage.replace('ceil', 'round'));
  write(root, CASE_FILE, '{"expected": "the answer"}\n');
  const later = commitAll(root, 'fix: round the page count');
  return { root, base, head, later };
}

/** Today's agent setup, as the checkout running the eval holds it. */
function overlayRepo() {
  const root = tempDir('overlay');
  write(root, 'AGENTS.md', "Today's agent setup.\n");
  write(root, 'CLAUDE.md', '@AGENTS.md\n');
  write(root, '.agents/skills/quality/SKILL.md', "Today's skill.\n");
  mkdirSync(path.join(root, '.claude/skills'), { recursive: true });
  symlinkSync(
    '../../.agents/skills/quality',
    path.join(root, '.claude/skills/quality'),
  );
  return root;
}

const plant = `--- a/src/page.ts
+++ b/src/page.ts
@@ -1,2 +1,2 @@
 export const pageSize = 25;
-export const lastPage = (count: number) => Math.ceil(count / pageSize);
+export const lastPage = (count: number) => Math.floor(count / pageSize);
`;

function build(evalCase: Partial<Case> = {}) {
  const source = sourceRepo();
  const dir = tempDir('checkout');
  const checkout = createCheckout({
    source: source.root,
    overlayFrom: overlayRepo(),
    evalCase: {
      id: 'last-page',
      description: 'Counts the pages.',
      base: source.base,
      head: source.head,
      ...evalCase,
    },
    dir,
  });
  return { ...checkout, source };
}

describe('createCheckout', () => {
  it('holds no commit after the head of the case', () => {
    const { dir, source } = build();

    // The history up to the case's base is there, as in a real checkout.
    expect(git(dir, 'rev-list', '--all')).toContain(source.base);
    expect(git(dir, 'rev-list', '--all')).not.toContain(source.later);
    expect(() =>
      git(dir, 'cat-file', '-e', `${source.later}^{commit}`),
    ).toThrow();
  });

  it('holds neither the case file nor the rest of the eval', () => {
    const { dir } = build();

    expect(existsSync(path.join(dir, 'evals'))).toBe(false);
    expect(git(dir, 'ls-files', 'evals')).toBe('');
    expect(git(dir, 'log', '--all', '--format=%H', '--', CASE_FILE)).toBe('');
  });

  it('refuses a case whose head commit holds its case file', () => {
    const source = sourceRepo();

    expect(() =>
      createCheckout({
        source: source.root,
        overlayFrom: overlayRepo(),
        evalCase: {
          id: 'last-page',
          description: 'Counts the pages.',
          base: source.head,
          head: source.later,
        },
        dir: tempDir('checkout'),
      }),
    ).toThrow(
      'Case last-page: its head commit already holds evals/cases/last-page.json',
    );
  });

  it('has no remote to push to, and does not name the repository it came from', () => {
    const { dir, source } = build();

    expect(git(dir, 'remote')).toBe('');
    expect(git(dir, 'config', '--local', '--list')).not.toMatch(/^remote\./m);
    expect(existsSync(path.join(dir, '.git/FETCH_HEAD'))).toBe(false);
    // grep lists the files under .git that hold the source's path: none.
    expect(
      spawnSync('grep', ['-rlF', source.root, path.join(dir, '.git')], {
        encoding: 'utf8',
      }).stdout,
    ).toBe('');
  });

  it("carries today's agent setup in the base, so the diff shows only the case", () => {
    const { dir, base } = build();

    expect(git(dir, 'show', `${base}:AGENTS.md`)).toBe("Today's agent setup.");
    expect(readFileSync(path.join(dir, 'AGENTS.md'), 'utf8')).toBe(
      "Today's agent setup.\n",
    );
    expect(
      readFileSync(path.join(dir, '.claude/skills/quality/SKILL.md'), 'utf8'),
    ).toBe("Today's skill.\n");
    expect(existsSync(path.join(dir, '.agents/skills/retired'))).toBe(false);
    expect(git(dir, 'diff', '--name-only', base)).toBe('src/page.ts');
    expect(git(dir, 'status', '--porcelain')).toBe('');
  });

  it("lists one commit over the base, under the head's own message", () => {
    const { dir, base, commits } = build();

    expect(commits).toMatch(/^[0-9a-f]{7,} feat: count the pages$/);
    expect(git(dir, 'log', '--format=%s', `${base}..HEAD`)).toBe(
      'feat: count the pages',
    );
  });

  it('plants the defect of the case in the head commit', () => {
    const { dir, base } = build({ plant });

    expect(git(dir, 'show', 'HEAD:src/page.ts')).toContain('Math.floor');
    expect(git(dir, 'diff', base)).toContain(
      '+export const lastPage = (count: number) => Math.floor(count / pageSize);',
    );
    expect(git(dir, 'status', '--porcelain')).toBe('');
  });

  it('builds the same commits for the same case and agent setup', () => {
    expect(build().base).toBe(build().base);
  });

  it('refuses a base that is not an ancestor of the head', () => {
    const source = sourceRepo();

    expect(() =>
      createCheckout({
        source: source.root,
        overlayFrom: overlayRepo(),
        evalCase: {
          id: 'last-page',
          description: 'Counts the pages.',
          base: source.head,
          head: source.base,
        },
        dir: tempDir('checkout'),
      }),
    ).toThrow('Case last-page: its base is not an ancestor of its head.');
  });
});

describe('overlayDigest', () => {
  it('stays the same for the same agent setup', () => {
    expect(overlayDigest(overlayRepo())).toBe(overlayDigest(overlayRepo()));
  });

  it('changes when a skill changes', () => {
    const root = overlayRepo();
    const before = overlayDigest(root);
    write(root, '.agents/skills/quality/SKILL.md', 'An edited skill.\n');

    expect(overlayDigest(root)).not.toBe(before);
  });

  it('changes when AGENTS.md changes', () => {
    const root = overlayRepo();
    const before = overlayDigest(root);
    write(root, 'AGENTS.md', 'An edited agent setup.\n');

    expect(overlayDigest(root)).not.toBe(before);
  });

  it('ignores a file outside the agent setup', () => {
    const root = overlayRepo();
    const before = overlayDigest(root);
    write(root, 'src/page.ts', pageSize);

    expect(overlayDigest(root)).toBe(before);
  });
});
