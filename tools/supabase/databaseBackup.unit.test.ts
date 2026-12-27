import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const spawnSync = vi.fn();

vi.mock('node:child_process', () => ({
  spawnSync: (...args: unknown[]) => spawnSync(...args),
}));

import {
  backUp,
  checkBeforeBackup,
  countRows,
  findProject,
  listProjects,
  parseEnvironment,
} from './databaseBackup';

const DUMPS: Record<string, string> = {
  'roles.sql': 'ALTER ROLE "anon" SET "statement_timeout" TO \'3s\';\n',
  'schema.sql':
    'SET row_security = off;\nCREATE TABLE "public"."players" ();\n',
  'data.sql':
    'COPY "public"."players" ("id", "surname") FROM stdin;\n1\tNovak\n2\tSmith\n\\.\n',
  'history_schema.sql':
    'CREATE TABLE IF NOT EXISTS "supabase_migrations"."schema_migrations" ();\n',
  'history_data.sql':
    'COPY "supabase_migrations"."schema_migrations" ("version") FROM stdin;\n20261019120000\n\\.\n',
};
const PREVIEW = { ref: 'previewref', name: 'Ricochet Preview' };

let root: string;
let folder: string;
let umask: number;

/** Plays the CLI: each dump writes its text, or exits 1 when it has none. */
function fakeDumps(dumps: Record<string, string | undefined>) {
  spawnSync.mockImplementation((_command: string, args: string[]) => {
    const file = args[args.indexOf('--file') + 1];
    const text = dumps[path.basename(file)];
    // As the CLI does when pg_dump fails halfway.
    writeFileSync(file, text ?? 'COPY "public"."pl');
    return { status: text === undefined ? 1 : 0 };
  });
}

beforeEach(() => {
  umask = process.umask();
  spawnSync.mockReset();
  root = mkdtempSync(path.join(tmpdir(), 'backup-test-'));
  folder = path.join(root, 'supabase/data/preview/backups');
  writeFileSync(
    path.join(root, 'package-lock.json'),
    JSON.stringify({
      packages: { 'node_modules/supabase': { version: '1.2.3' } },
    }),
  );
});

afterEach(() => {
  process.umask(umask);
  rmSync(root, { recursive: true, force: true });
});

describe('parseEnvironment', () => {
  it('takes exactly one known environment', () => {
    expect(parseEnvironment(['production'])).toBe('production');
    expect(parseEnvironment(['staging'])).toBeUndefined();
    expect(parseEnvironment([])).toBeUndefined();
    expect(parseEnvironment(['preview', 'secret'])).toBeUndefined();
  });
});

describe('checkBeforeBackup', () => {
  /** Plays Git and Docker, each with the exit status given. */
  function fakeStatus(status: { git: number; docker: number | null }) {
    spawnSync.mockImplementation((command: 'git' | 'docker') => ({
      status: status[command],
    }));
  }

  it.each(['preview', 'production'] as const)(
    'refuses %s in the dev container before it runs anything, and takes it on macOS',
    (environment) => {
      fakeStatus({ git: 0, docker: 0 });

      expect(() => checkBeforeBackup(root, environment, 'linux')).toThrow(
        'never in the dev container',
      );
      expect(spawnSync).not.toHaveBeenCalled();
      expect(checkBeforeBackup(root, environment, 'darwin')).toBe(
        path.join(root, 'supabase/data', environment, 'backups'),
      );
    },
  );

  it('takes the local stack in the dev container', () => {
    fakeStatus({ git: 0, docker: 0 });
    expect(checkBeforeBackup(root, 'local', 'linux')).toBe(
      path.join(root, 'supabase/data/local/backups'),
    );
  });

  it.each([1, 128])(
    "refuses a folder that Git doesn't ignore or can't tell about (exit %i)",
    (git) => {
      fakeStatus({ git, docker: 0 });
      expect(() => checkBeforeBackup(root, 'preview', 'darwin')).toThrow(
        "Git doesn't ignore",
      );
    },
  );

  it.each([1, null])(
    'refuses to start without Docker (exit status %s)',
    (docker) => {
      fakeStatus({ git: 0, docker });
      expect(() => checkBeforeBackup(root, 'preview', 'darwin')).toThrow(
        'Docker is not running',
      );
    },
  );
});

describe('listProjects', () => {
  it('reads the ref and the name of each project with the pinned CLI', () => {
    spawnSync.mockReturnValue({
      status: 0,
      stdout: JSON.stringify({
        projects: [{ id: 'previewref', name: 'Ricochet Preview', region: 'x' }],
        message: '',
      }),
    });

    expect(listProjects(root)).toEqual([PREVIEW]);
    expect(spawnSync.mock.calls[0][1]).toContain('supabase@1.2.3');
  });

  it('names the login when the CLI fails', () => {
    spawnSync.mockReturnValue({ status: 1, stdout: '' });
    expect(() => listProjects(root)).toThrow('supabase login');
  });
});

describe('findProject', () => {
  const production = { ref: 'productionref', name: 'Ricochet' };

  it('takes a project by its exact name only', () => {
    const projects = [production, PREVIEW];
    expect(findProject(projects, 'Ricochet Preview')).toBe(PREVIEW);
    for (const answer of ['', '1', 'preview', 'ricochet', 'previewref']) {
      expect(() => findProject(projects, answer)).toThrow(
        `No project has the name "${answer}". Nothing was saved.`,
      );
    }
  });

  it('refuses a name that two projects have', () => {
    const twin = { ref: 'otherref', name: PREVIEW.name };
    expect(() => findProject([PREVIEW, twin], PREVIEW.name)).toThrow(
      'More than one project has the name',
    );
  });
});

describe('countRows', () => {
  it('counts the rows of each table, an empty one included', () => {
    const dump = [
      'SET row_security = off;',
      'COPY "auth"."users" ("id") FROM stdin;',
      '\\.',
      'COPY "public"."players" ("id", "surname") FROM stdin;',
      '1\tNovák',
      '2\t\\\\.',
      // Text that looks like SQL is still a row.
      'COPY "public"."fake" ("id") FROM stdin;',
      '\\.',
      'RESET ALL;',
    ].join('\n');

    expect(countRows(Buffer.from(dump))).toEqual({
      'auth.users': 0,
      'public.players': 3,
    });
  });

  it('fails on a dump that ends in the middle of a table', () => {
    const dump = 'COPY "public"."players" ("id") FROM stdin;\n1\n2';
    expect(() => countRows(Buffer.from(dump))).toThrow('public.players');
  });
});

describe('backUp', () => {
  const now = new Date('2026-12-27T21:05:33.123Z');

  it('saves the five dumps and the record in a folder named by date and time', () => {
    fakeDumps(DUMPS);

    const { target } = backUp(root, folder, 'preview', PREVIEW, now);

    expect(target).toBe(path.join(folder, '2026-12-27T21-05-33Z'));
    expect(readdirSync(target).sort()).toEqual(
      [...Object.keys(DUMPS), 'backup.json'].sort(),
    );
    expect(
      JSON.parse(readFileSync(path.join(target, 'backup.json'), 'utf8')),
    ).toEqual({
      environment: 'preview',
      project: PREVIEW,
      createdAt: '2026-12-27T21:05:33.123Z',
      rows: { 'public.players': 2, 'supabase_migrations.schema_migrations': 1 },
    });
  });

  it('lets only the user read the backup', () => {
    fakeDumps(DUMPS);

    const { target } = backUp(root, folder, 'preview', PREVIEW, now);

    expect(statSync(target).mode & 0o777).toBe(0o700);
    for (const file of readdirSync(target)) {
      expect(statSync(path.join(target, file)).mode & 0o777).toBe(0o600);
    }
  });

  it('dumps the chosen project, and the local stack without a remote', () => {
    fakeDumps(DUMPS);
    backUp(root, folder, 'preview', PREVIEW, now);
    for (const [, args] of spawnSync.mock.calls) {
      expect(args).toContain('--remote=previewref');
    }

    spawnSync.mockClear();
    backUp(root, path.join(root, 'local'), 'local', PREVIEW, now);
    expect(spawnSync.mock.calls).toHaveLength(5);
    for (const [, args] of spawnSync.mock.calls) {
      expect(args.join(' ')).not.toContain('--remote');
    }
  });

  it.each(Object.keys(DUMPS))(
    'stops and leaves no backup when the dump of %s fails',
    (file) => {
      fakeDumps({ ...DUMPS, [file]: undefined });

      expect(() => backUp(root, folder, 'preview', PREVIEW, now)).toThrow(
        `The dump of ${file} failed. No backup was saved.`,
      );
      expect(readdirSync(folder)).toEqual([]);
    },
  );

  it.each([
    ['roles.sql', ''],
    ['schema.sql', 'SET row_security = off;\n'],
    ['data.sql', 'SET row_security = off;\nRESET ALL;\n'],
    ['history_schema.sql', 'SET row_security = off;\n'],
    ['history_data.sql', 'RESET ALL;\n'],
  ])(
    'stops and leaves no backup when the dump of %s is empty',
    (file, text) => {
      fakeDumps({ ...DUMPS, [file]: text });

      expect(() => backUp(root, folder, 'preview', PREVIEW, now)).toThrow(
        `The dump of ${file} is empty. No backup was saved.`,
      );
      expect(readdirSync(folder)).toEqual([]);
    },
  );

  it('keeps the earlier backups when one fails', () => {
    const earlier = path.join(folder, '2026-12-01T00-00-00Z');
    mkdirSync(earlier, { recursive: true });
    fakeDumps({ ...DUMPS, 'data.sql': undefined });

    expect(() => backUp(root, folder, 'preview', PREVIEW, now)).toThrow();
    expect(existsSync(earlier)).toBe(true);
  });
});
