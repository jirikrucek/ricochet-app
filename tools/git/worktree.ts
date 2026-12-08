// `npm run worktree:add -- <branch>` and `npm run worktree:remove -- <branch>`:
// git worktree add and remove, plus what a worktree needs to run
// `npm run verify` beside other checkouts (docs/guides/testing-guide.md#worktrees).
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import {
  freeSlot,
  readWorktreeEnv,
  slotOf,
  WORKTREE_ENV_FILE,
  worktreeEnv,
} from './worktreeEnv.ts';

type Worktree = { path: string; branch?: string };

function run(command: string, args: string[], cwd?: string) {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function git(args: string[], cwd?: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

// The first entry `git worktree list` prints is the main checkout.
function listWorktrees(): Worktree[] {
  return git(['worktree', 'list', '--porcelain'])
    .split('\n\n')
    .map((entry) => {
      const lines = entry.split('\n');
      const field = (name: string) =>
        lines
          .find((line) => line.startsWith(`${name} `))
          ?.slice(name.length + 1);
      return {
        path: field('worktree') ?? '',
        branch: field('branch')?.replace(/^refs\/heads\//, ''),
      };
    });
}

function add(branch: string) {
  const [main, ...others] = listWorktrees();
  // A sibling of the main checkout, so ESLint, Vitest and Prettier there
  // never scan it. Its folder name is also its Supabase project ID, which
  // names the stack's Docker containers and volumes.
  const name = `${path.basename(main.path)}-${branch.replace(/[^\w.-]+/g, '-')}`;
  const folder = path.join(path.dirname(main.path), name);
  if (existsSync(folder)) {
    throw new Error(`${folder} already exists.`);
  }
  const slot = freeSlot(
    others.map((worktree) => {
      const env = readWorktreeEnv(worktree.path);
      return env && slotOf(env);
    }),
  );

  run('git', ['fetch', 'origin', 'main'], main.path);
  // --no-track: the branch's upstream is set by its first
  // `git push -u origin <branch>`, never origin/main.
  run(
    'git',
    ['worktree', 'add', '--no-track', '-b', branch, folder, 'origin/main'],
    main.path,
  );

  const configToml = readFileSync(
    path.join(folder, 'supabase/config.toml'),
    'utf8',
  );
  const env = worktreeEnv(configToml, name, slot);
  writeFileSync(
    path.join(folder, WORKTREE_ENV_FILE),
    [
      `# This worktree's own local Supabase stack and E2E port, written by`,
      `# \`npm run worktree:add\` (docs/guides/testing-guide.md#worktrees).`,
      ...Object.entries(env).map(([key, value]) => `${key}=${value}`),
      '',
    ].join('\n'),
  );

  if (existsSync(path.join(main.path, '.env.local'))) {
    copyFileSync(
      path.join(main.path, '.env.local'),
      path.join(folder, '.env.local'),
    );
  }
  // test:e2e reads Chromium from the checkout's .playwright-browsers, so
  // the worktree shares the main checkout's download.
  symlinkSync(
    path.join(main.path, '.playwright-browsers'),
    path.join(folder, '.playwright-browsers'),
  );

  run('npm', ['ci'], folder);

  console.log(
    `\nWorktree ready: ${folder} on branch ${branch}, Supabase project ${name}, API port ${env.SUPABASE_API_PORT}, E2E port ${env.E2E_PORT}.` +
      `\nIts Supabase stack starts on the first test:integration or test:e2e run.` +
      `\nRemove it with \`npm run worktree:remove -- ${branch}\`.`,
  );
}

function remove(target: string, force: boolean) {
  const [main, ...others] = listWorktrees();
  const worktree = others.find(
    (candidate) =>
      candidate.branch === target || candidate.path === path.resolve(target),
  );
  if (!worktree) {
    throw new Error(
      `No worktree other than the main checkout has the branch or path ${target}.`,
    );
  }
  if (!force && git(['status', '--porcelain'], worktree.path) !== '') {
    throw new Error(
      `${worktree.path} has uncommitted changes. Commit or discard them, or pass --force to lose them.`,
    );
  }

  const projectId = readWorktreeEnv(worktree.path)?.SUPABASE_PROJECT_ID;
  const mainProjectId = /^project_id\s*=\s*"([^"]+)"/m.exec(
    readFileSync(path.join(main.path, 'supabase/config.toml'), 'utf8'),
  )?.[1];
  // Never the main checkout's stack, even from a hand-edited env file.
  if (projectId && projectId !== mainProjectId) {
    // --no-backup deletes the stack's Docker volumes too.
    run(
      'npx',
      [
        '--no-install',
        'supabase',
        'stop',
        '--no-backup',
        '--project-id',
        projectId,
      ],
      worktree.path,
    );
  }
  // --force is needed for the gitignored files (node_modules, the env
  // files) when the worktree has changes; the clean check above guards it.
  run(
    'git',
    ['worktree', 'remove', ...(force ? ['--force'] : []), worktree.path],
    main.path,
  );
  console.log(
    `\nRemoved ${worktree.path}. Its branch ${worktree.branch ?? ''} is kept; delete it with \`git branch -D\` once merged.`,
  );
}

const [command, target, ...flags] = process.argv.slice(2);
const usage =
  'Usage: npm run worktree:add -- <branch>\n       npm run worktree:remove -- <branch or path> [--force]';
try {
  if (command === 'add' && target && flags.length === 0) {
    add(target);
  } else if (
    command === 'remove' &&
    target &&
    flags.every((flag) => flag === '--force')
  ) {
    remove(target, flags.includes('--force'));
  } else {
    console.error(usage);
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
