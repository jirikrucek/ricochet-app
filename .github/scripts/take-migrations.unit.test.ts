import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = join(import.meta.dirname, 'take-migrations.sh');
const onMain = '20260101000000_create_courts.sql';
const added = '20260102000000_add_court_names.sql';

let directory: string;
let folder: string;

// No user or system git config, so a developer's hooks or signing don't run.
const env = {
  PATH: process.env.PATH,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
};

function git(...args: string[]) {
  return execFileSync(
    'git',
    ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args],
    { cwd: directory, encoding: 'utf8', env },
  ).trim();
}

function commit() {
  git('add', '.');
  git('commit', '--quiet', '-m', 'test');
  return git('rev-parse', 'HEAD');
}

// Commits what `change` does to a pull request's branch, goes back to main,
// and runs the script on that commit.
function takeFrom(change: () => void) {
  git('switch', '--quiet', '-c', 'pull-request');
  change();
  const headSha = commit();
  git('switch', '--quiet', 'main');
  return spawnSync('bash', [script], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...env, HEAD_SHA: headSha },
  });
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'take-migrations-'));
  folder = join(directory, 'supabase/migrations');
  mkdirSync(folder, { recursive: true });
  git('init', '--quiet', '--initial-branch=main');
  writeFileSync(join(folder, onMain), 'create table courts (id int);\n');
  writeFileSync(join(directory, 'script.mjs'), 'main');
  commit();
});

afterEach(() => rmSync(directory, { recursive: true, force: true }));

describe('take-migrations', () => {
  it("takes the pull request's migrations and leaves every other file main's", () => {
    const run = takeFrom(() => {
      writeFileSync(join(folder, added), 'alter table courts add name text;\n');
      writeFileSync(join(directory, 'script.mjs'), 'pull request');
    });

    expect(run.status).toBe(0);
    expect(readdirSync(folder)).toEqual([onMain, added]);
    expect(readFileSync(join(folder, added), 'utf8')).toBe(
      'alter table courts add name text;\n',
    );
    expect(readFileSync(join(directory, 'script.mjs'), 'utf8')).toBe('main');
  });

  it('drops a migration the pull request removed', () => {
    const run = takeFrom(() => {
      rmSync(join(folder, onMain));
      writeFileSync(join(folder, added), 'select 1;\n');
    });

    expect(run.status).toBe(0);
    expect(readdirSync(folder)).toEqual([added]);
  });

  it('refuses a symlink with the name of a migration', () => {
    const run = takeFrom(() =>
      symlinkSync('/proc/self/environ', join(folder, added)),
    );

    expect(run.status).toBe(1);
    expect(run.stdout).toContain('::error::');
    expect(readdirSync(folder)).not.toContain(added);
  });

  it('refuses a file that is not named as a migration', () => {
    const run = takeFrom(() => writeFileSync(join(folder, 'notes.md'), 'x'));

    expect(run.status).toBe(1);
    expect(run.stdout).toContain('::error::');
  });
});
