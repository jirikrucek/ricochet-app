// `npm run worktree:add -- <branch>` and `npm run worktree:remove -- <branch>`:
// git worktree add and remove, plus what a worktree needs to run
// `npm run verify` beside other checkouts (docs/guides/testing-guide.md#worktrees).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import {
  configPorts,
  configProjectId,
  freeSlot,
  parseWorktreeList,
  readWorktreeEnv,
  slotOf,
  stoppableProjectId,
  WORKTREE_ENV_FILE,
  worktreeEnv,
  worktreeEnvFile,
  worktreeEnvLocal,
  worktreeFolder,
} from './worktreeEnv.ts';

function run(command: string, args: string[], cwd?: string) {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function git(args: string[], cwd?: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function listWorktrees() {
  return parseWorktreeList(git(['worktree', 'list', '--porcelain']));
}

function readConfig(root: string): string {
  return readFileSync(path.join(root, 'supabase/config.toml'), 'utf8');
}

function add(branch: string) {
  const [main, ...others] = listWorktrees();
  // Beside the main checkout, so ESLint, Vitest and Prettier there never
  // scan it.
  const folder = worktreeFolder(main.path, branch);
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

  try {
    const configToml = readConfig(folder);
    const env = worktreeEnv(configToml, path.basename(folder), slot);
    writeFileSync(path.join(folder, WORKTREE_ENV_FILE), worktreeEnvFile(env));

    const envLocal = path.join(main.path, '.env.local');
    if (existsSync(envLocal)) {
      writeFileSync(
        path.join(folder, '.env.local'),
        worktreeEnvLocal(
          readFileSync(envLocal, 'utf8'),
          configPorts(configToml).SUPABASE_API_PORT,
          Number(env.SUPABASE_API_PORT),
        ),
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
      `\nWorktree ready: ${folder} on branch ${branch}, Supabase project ${env.SUPABASE_PROJECT_ID}, API port ${env.SUPABASE_API_PORT}, E2E port ${env.E2E_PORT}.` +
        `\nIts Supabase stack starts on the first test:integration or test:e2e run.` +
        `\nRemove it with \`npm run worktree:remove -- ${branch}\`.`,
    );
  } catch (error) {
    throw new Error(
      `Setting up ${folder} failed, so it is incomplete. Remove it with \`npm run worktree:remove -- ${branch} --force\` and \`git branch -D ${branch}\`, then try again.`,
      { cause: error },
    );
  }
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
  // Checked before the stack is stopped and its volumes deleted, so a
  // removal git would refuse never loses the stack's data first.
  if (!force && git(['status', '--porcelain'], worktree.path) !== '') {
    throw new Error(
      `${worktree.path} has uncommitted changes. Commit or discard them, or pass --force to lose them.`,
    );
  }

  const projectId = stoppableProjectId(
    readWorktreeEnv(worktree.path),
    worktree.path,
    configProjectId(readConfig(main.path)),
  );
  if (projectId) {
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
  } else {
    console.log(
      `No Supabase stack of ${worktree.path} to stop: its ${WORKTREE_ENV_FILE} is missing or names another project.`,
    );
  }
  run(
    'git',
    ['worktree', 'remove', ...(force ? ['--force'] : []), worktree.path],
    main.path,
  );
  console.log(
    `\nRemoved ${worktree.path}.` +
      (worktree.branch
        ? ` Its branch ${worktree.branch} is kept; delete it with \`git branch -D ${worktree.branch}\` once merged.`
        : ''),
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
  if (error instanceof Error && error.cause instanceof Error) {
    console.error(error.cause.message);
  }
  process.exitCode = 1;
}
