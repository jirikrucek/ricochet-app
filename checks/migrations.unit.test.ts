import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { checkMigrations, type Migration } from './migrations';

const migration = (file: string, sql = `create table ${file.slice(15, -4)};`) =>
  ({ file, sql }) satisfies Migration;

const courts = migration('20260101000000_courts.sql');
const names = migration(
  '20260103000000_names.sql',
  '-- Names of courts.\nalter table courts add column name text;\n',
);
const onMain = [courts, names];

const older = migration('20260102000000_lights.sql');
const newer = migration('20260104000000_lights.sql');

/** The report of a branch that left main at its newest commit. */
const check = (branch: Migration[], main = onMain) =>
  checkMigrations({ base: onMain, branch, main });

describe('checkMigrations', () => {
  it('fails an added migration older than the newest one on main, naming the file', () => {
    expect(check([...onMain, older])).toMatchObject({
      newest: '20260103000000',
      failures: [
        {
          file: older.file,
          problem: 'its timestamp is not newer than 20260103000000',
        },
      ],
      warnings: [],
    });
  });

  it('fails an added migration with the timestamp of the newest one on main', () => {
    const twin = migration('20260103000000_lights.sql');

    expect(check([...onMain, twin]).failures).toMatchObject([
      { file: twin.file },
    ]);
  });

  it('compares with what main has now, not with where the branch left it', () => {
    const report = checkMigrations({
      base: [courts],
      branch: [courts, older],
      main: onMain,
    });

    expect(report.failures).toMatchObject([{ file: older.file }]);
    // Main's newer migration is not one the branch deleted.
    expect(report.warnings).toEqual([]);
  });

  it('passes an added migration newer than the newest one on main', () => {
    expect(check([...onMain, newer])).toMatchObject({
      failures: [],
      warnings: [],
    });
  });

  it('passes a branch that changes no migration', () => {
    expect(check(onMain)).toMatchObject({ failures: [], warnings: [] });
  });

  it('passes a migration that main already has', () => {
    const report = checkMigrations({
      base: [courts],
      branch: onMain,
      main: [...onMain, newer],
    });

    expect(report).toMatchObject({ failures: [], warnings: [] });
  });

  it.each([
    [
      'edited',
      [courts, { ...names, sql: 'alter table courts add column name int;' }],
      'its SQL was edited',
    ],
    ['deleted', [courts], 'it was deleted, or given another timestamp'],
    [
      'renamed',
      [courts, { ...names, file: '20260103000000_court_names.sql' }],
      'it was renamed to 20260103000000_court_names.sql',
    ],
  ])(
    'warns and passes when a migration on main is %s',
    (_, branch, problem) => {
      expect(check(branch)).toMatchObject({
        failures: [],
        warnings: [{ file: names.file, problem }],
      });
    },
  );

  it('warns that a migration on main was renamed and edited', () => {
    const renamed = {
      file: '20260103000000_court_names.sql',
      sql: 'alter table courts add column name int;',
    };

    expect(check([courts, renamed])).toMatchObject({
      failures: [],
      warnings: [
        {
          file: names.file,
          problem: `it was renamed to ${renamed.file} and its SQL was edited`,
        },
      ],
    });
  });

  it('warns about an edit of a migration that main got after the branch left', () => {
    const report = checkMigrations({
      base: [courts],
      branch: [courts, { ...names, sql: 'select 1;' }],
      main: onMain,
    });

    expect(report).toMatchObject({
      failures: [],
      warnings: [
        { file: names.file, problem: 'its SQL differs from the one on main' },
      ],
    });
  });

  it('warns and passes when a migration on main moves to a newer timestamp', () => {
    const moved = { ...names, file: '20260104000000_names.sql' };

    expect(check([courts, moved])).toMatchObject({
      failures: [],
      warnings: [{ file: names.file }],
    });
  });

  it('fails a migration on main that moves to an older timestamp', () => {
    const moved = { ...names, file: '20260102000000_names.sql' };

    expect(check([courts, moved])).toMatchObject({
      failures: [{ file: moved.file }],
      warnings: [{ file: names.file }],
    });
  });

  it('does not warn about an edit of only -- comments', () => {
    const reworded = {
      ...names,
      sql: names.sql.replace('Names of courts.', 'What each court is called.'),
    };

    expect(check([courts, reworded]).warnings).toEqual([]);
  });

  it('fails an added file without a migration name, which has no timestamp', () => {
    const misnamed = migration('20260104000000_add-lights.sql');

    expect(check([...onMain, misnamed]).failures).toMatchObject([
      { file: misnamed.file },
    ]);
  });
});

// The script against a repository of its own, so what it reads with git is
// tested too: the merge base and main's newest commit.
describe('npm run migrations:check', () => {
  const script = path.join(import.meta.dirname, 'checkMigrations.ts');
  // Without the caller's git and CI settings, such as BASE_REF.
  const env = {
    PATH: process.env.PATH,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
  };
  let root: string;

  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: root, env, stdio: 'ignore' });
  const file = ({ file }: Migration) =>
    path.join(root, 'supabase/migrations', file);
  const write = (entry: Migration) => writeFileSync(file(entry), entry.sql);
  const commit = () => {
    git('add', '.');
    git('commit', '-m', 'change');
  };
  const run = (extra: Record<string, string> = {}) =>
    spawnSync(process.execPath, [script, root], {
      env: { ...env, ...extra },
      encoding: 'utf8',
    });

  // A branch that left main before main got its newest migration.
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'migrations-'));
    mkdirSync(path.join(root, 'supabase/migrations'), { recursive: true });
    git('init', '--initial-branch=main');
    write(courts);
    commit();
    git('branch', 'change');
    write(names);
    commit();
    git('switch', 'change');
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('fails on an added migration older than main, before it is committed', () => {
    write(older);

    const result = run();

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`supabase/migrations/${older.file}`);
    expect(result.stderr).not.toContain(names.file);
  });

  it('passes on an added migration newer than main', () => {
    write(newer);
    commit();

    const result = run();

    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
  });

  it('warns and passes on a changed migration that main has', () => {
    renameSync(file(courts), file(newer));

    const result = run();

    expect(result.status).toBe(0);
    expect(result.stderr).toContain(`supabase/migrations/${courts.file}`);
    expect(result.stdout).not.toContain('::warning');
  });

  it('annotates the warning on GitHub', () => {
    write({ ...courts, sql: 'drop table courts;' });

    const result = run({ GITHUB_ACTIONS: 'true' });

    expect(result.status).toBe(0);
    // The annotation names the file and says what the change does.
    expect(result.stdout).toMatch(
      new RegExp(
        `^::warning .*${courts.file}.*holds back every new frontend`,
        'm',
      ),
    );
  });

  it('fails when the branch shares no history with the base', () => {
    const result = run({ BASE_REF: 'missing' });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('No merge base of HEAD with missing');
  });
});
