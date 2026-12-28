import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const spawnSync = vi.fn();

vi.mock('node:child_process', () => ({
  spawnSync: (...args: unknown[]) => spawnSync(...args),
}));

import { type Environment, PROJECT_REFS } from './databaseBackup';
import {
  parseRestoreRequest,
  restorableRoles,
  restore,
  type RestoreSteps,
} from './databaseRestore';

const NEW_PROJECT = 'abcdefghijklmnopqrst';
const ROWS = {
  'public.players': 2,
  'supabase_migrations.schema_migrations': 1,
};
const FILES: Record<string, string> = {
  'roles.sql': 'RESET ALL;\n',
  'schema.sql': 'CREATE TABLE "public"."players" ();\n',
  'data.sql':
    'COPY "public"."players" ("id") FROM stdin;\n1\n2\n\\.\nRESET ALL;\n',
  'history_schema.sql':
    'CREATE TABLE IF NOT EXISTS "supabase_migrations"."schema_migrations" ();\n',
  'history_data.sql':
    'COPY "supabase_migrations"."schema_migrations" ("version") FROM stdin;\n20261019120000\n\\.\n',
};

let folder: string;

function saveBackup(environment: Environment, project?: string) {
  mkdirSync(folder, { recursive: true });
  for (const [file, text] of Object.entries(FILES)) {
    writeFileSync(path.join(folder, file), text);
  }
  writeFileSync(
    path.join(folder, 'backup.json'),
    JSON.stringify({
      environment,
      project: project ?? PROJECT_REFS[environment],
      createdAt: '2026-12-27T21:05:33.123Z',
      rows: ROWS,
    }),
  );
}

/** Plays the database and the person, and notes the order of the steps. */
function fakeSteps({
  content = ['drop table if exists public.players cascade'],
  answer = 'preview',
  rows = ROWS as Record<string, number>,
} = {}) {
  const done: string[] = [];
  const output: string[] = [];
  const steps: RestoreSteps = {
    listContent: (project) => {
      done.push(`list ${project}`);
      return Promise.resolve(content);
    },
    ask: () => {
      done.push('ask');
      return Promise.resolve(answer);
    },
    backUp: (environment) => {
      done.push(`back up ${environment}`);
      return '/backups/new';
    },
    replaceContent: (project) => {
      done.push(`replace ${project}`);
      return Promise.resolve();
    },
    countTables: () => Promise.resolve(rows),
    log: (message) => output.push(message),
  };
  return { steps, done, output };
}

const run = (
  environment: Environment,
  steps: RestoreSteps,
  newProject?: string,
  platform: NodeJS.Platform = 'darwin',
) => restore('/repo', { environment, folder, newProject }, steps, platform);

beforeEach(() => {
  // Git ignores the backup folder, and Docker runs.
  spawnSync.mockReset().mockReturnValue({ status: 0 });
  folder = mkdtempSync(path.join(tmpdir(), 'restore-test-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

describe('parseRestoreRequest', () => {
  it('takes an environment, a folder and optionally a project ref', () => {
    expect(parseRestoreRequest(['preview', '/b'])).toEqual({
      environment: 'preview',
      folder: '/b',
      newProject: undefined,
    });
    expect(parseRestoreRequest(['production', '/b', NEW_PROJECT])).toEqual({
      environment: 'production',
      folder: '/b',
      newProject: NEW_PROJECT,
    });
  });

  it.each([
    [[]],
    [['preview']],
    [['staging', '/b']],
    [['preview', '/b', 'postgresql://postgres:secret@db.example.com/postgres']],
    [['preview', '/b', '--local']],
    [['preview', '/b', NEW_PROJECT, 'more']],
  ])('refuses %j', (args) => {
    expect(parseRestoreRequest(args)).toBeUndefined();
  });
});

describe('restore', () => {
  it.each(['preview', 'production'] as const)(
    "backs up %s's own project before it replaces its content",
    async (environment) => {
      saveBackup(environment);
      const { steps, done } = fakeSteps({ answer: environment });

      await expect(run(environment, steps)).resolves.toBe(true);

      const ref = PROJECT_REFS[environment];
      expect(done).toEqual([
        `list ${ref}`,
        'ask',
        `back up ${environment}`,
        `replace ${ref}`,
      ]);
    },
  );

  it('restores into an empty project without a backup of it', async () => {
    saveBackup('preview');
    const { steps, done } = fakeSteps({ content: [] });

    await run('preview', steps, NEW_PROJECT);

    expect(done).toEqual([
      `list ${NEW_PROJECT}`,
      'ask',
      `replace ${NEW_PROJECT}`,
    ]);
  });

  it('shows the environment, the project and the date before it asks', async () => {
    saveBackup('preview');
    const { steps, output } = fakeSteps({ answer: '' });

    await expect(run('preview', steps)).rejects.toThrow();

    expect(output.join('\n')).toContain('preview');
    expect(output.join('\n')).toContain(PROJECT_REFS.preview);
    expect(output.join('\n')).toContain('2026-12-27T21:05:33.123Z');
  });

  it("refuses another project that isn't empty", async () => {
    saveBackup('preview');
    const { steps, done } = fakeSteps();

    await expect(run('preview', steps, NEW_PROJECT)).rejects.toThrow(
      'neither empty nor the preview project the backup came from',
    );
    expect(done).toEqual([`list ${NEW_PROJECT}`]);
  });

  it.each([
    ['preview', PROJECT_REFS.production, 'is production'],
    ['production', PROJECT_REFS.preview, 'is preview'],
    ['local', NEW_PROJECT, 'only into a local stack'],
  ] as const)(
    'refuses a backup of %s for the project %s, even an empty one',
    async (environment, project, message) => {
      saveBackup(environment);
      const { steps, done } = fakeSteps({ content: [] });

      await expect(run(environment, steps, project)).rejects.toThrow(message);
      expect(done).toEqual([]);
    },
  );

  it('refuses a backup of another environment than the one named', async () => {
    saveBackup('production');
    const { steps, done } = fakeSteps();

    await expect(run('preview', steps)).rejects.toThrow(
      'a backup of production, not of preview',
    );
    expect(done).toEqual([]);
  });

  it("refuses a backup's own project once the environment has moved to another", async () => {
    saveBackup('preview', NEW_PROJECT);
    const { steps, done } = fakeSteps();

    await expect(run('preview', steps)).rejects.toThrow('no longer preview');
    expect(done).toEqual([]);
  });

  // The backup before the restore would be one of the environment's new project.
  it.each([
    ['the old project, which the backup came from', NEW_PROJECT],
    ['the new project', PROJECT_REFS.preview],
  ])('refuses %s after a move, unless it is empty', async (_which, project) => {
    saveBackup('preview', NEW_PROJECT);

    const full = fakeSteps();
    await expect(run('preview', full.steps, project)).rejects.toThrow(
      'neither empty nor',
    );
    expect(full.done).toEqual([`list ${project}`]);

    const empty = fakeSteps({ content: [] });
    await run('preview', empty.steps, project);
    expect(empty.done.at(-1)).toBe(`replace ${project}`);
  });

  it.each([...Object.keys(FILES), 'backup.json'])(
    'refuses a backup without %s',
    async (file) => {
      saveBackup('preview');
      rmSync(path.join(folder, file));
      const { steps, done } = fakeSteps();

      await expect(run('preview', steps)).rejects.toThrow('is incomplete');
      expect(done).toEqual([]);
    },
  );

  it.each([
    ['an empty file', 'schema.sql', ''],
    ['a missing row', 'data.sql', FILES['data.sql'].replace('2\n', '')],
    ['a file cut off in a table', 'data.sql', FILES['data.sql'].slice(0, 45)],
  ])('refuses a backup with %s', async (_what, file, text) => {
    saveBackup('preview');
    writeFileSync(path.join(folder, file), text);
    const { steps, done } = fakeSteps();

    await expect(run('preview', steps)).rejects.toThrow();
    expect(done).toEqual([]);
  });

  it.each(['', 'y', 'production', 'Preview'])(
    'changes nothing when the person types "%s"',
    async (answer) => {
      saveBackup('preview');
      const { steps, done } = fakeSteps({ answer });

      await expect(run('preview', steps)).rejects.toThrow(
        'Nothing was changed',
      );
      expect(done).toEqual([`list ${PROJECT_REFS.preview}`, 'ask']);
    },
  );

  it('changes nothing when the backup before it fails', async () => {
    saveBackup('preview');
    const { steps, done } = fakeSteps();
    steps.backUp = () => {
      throw new Error('The dump of data.sql failed.');
    };

    await expect(run('preview', steps)).rejects.toThrow('The dump of data.sql');
    expect(done).not.toContain(`replace ${PROJECT_REFS.preview}`);
  });

  it.each(['preview', 'production'] as const)(
    'refuses %s in the dev container before it runs anything',
    async (environment) => {
      saveBackup(environment);
      const { steps, done } = fakeSteps({ answer: environment });

      await expect(run(environment, steps, undefined, 'linux')).rejects.toThrow(
        'never in the dev container',
      );
      expect(spawnSync).not.toHaveBeenCalled();
      expect(done).toEqual([]);
    },
  );

  it('restores the local stack in the dev container', async () => {
    saveBackup('local');
    const { steps, done } = fakeSteps({ answer: 'local' });

    await run('local', steps, undefined, 'linux');

    expect(done).toContain('replace local');
  });

  it('says that the backup is restored when only the count fails', async () => {
    saveBackup('preview');
    const { steps } = fakeSteps();
    steps.countTables = () => Promise.reject(new Error('psql failed.'));

    await expect(run('preview', steps)).rejects.toThrow(
      'The backup is restored, but',
    );
  });

  it('reports each table that has another number of rows than the backup', async () => {
    saveBackup('preview');
    const { steps, output } = fakeSteps({ rows: { 'public.players': 1 } });

    await expect(run('preview', steps)).resolves.toBe(false);

    expect(output.at(-1)).toContain('public.players: 1, not 2');
    expect(output.at(-1)).toContain(
      'supabase_migrations.schema_migrations: no such table, not 1',
    );
  });
});

describe('restorableRoles', () => {
  it("leaves out the settings of Supabase's own roles, which postgres may not change", () => {
    const kept = [
      "SET client_encoding = 'UTF8';",
      'ALTER ROLE "anon" SET "statement_timeout" TO \'3s\';',
      'CREATE ROLE "pgbouncer_stats";',
      'ALTER ROLE "pgbouncer_stats" SET "statement_timeout" TO \'0\';',
      'ALTER ROLE "pgsodium_reports" SET "statement_timeout" TO \'0\';',
      'ALTER ROLE "postgres" SET "statement_timeout" TO \'0\';',
      'RESET ALL;',
    ];
    const leftOut = [
      'supabase_admin',
      'cli_login_postgres',
      'dashboard_user',
      'pgbouncer',
      'pgsodium_keyholder',
      'pgsodium_keyiduser',
      'pgsodium_keymaker',
      'pgtle_admin',
    ].map((role) => `ALTER ROLE "${role}" SET "statement_timeout" TO '0';`);
    expect(restorableRoles([...leftOut, ...kept, ''].join('\n')).trim()).toBe(
      kept.join('\n'),
    );
  });
});
