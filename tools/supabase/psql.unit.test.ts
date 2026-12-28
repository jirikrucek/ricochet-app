import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { spawn, spawnSync } = vi.hoisted(() => ({
  spawn: vi.fn(),
  spawnSync: vi.fn(),
}));

vi.mock('node:child_process', () => ({ spawn, spawnSync }));

import { readConnection, runSql } from './psql';

const SCRIPT = `#!/usr/bin/env bash
export PGHOST="db.example.com"
export PGPORT="5432"
export PGUSER="cli_login_postgres.abcdefghijklmnopqrst"
export PGPASSWORD="a"b$c="
export PGDATABASE="postgres"

pg_dump \\
    --schema-only
`;

describe('readConnection', () => {
  it("reads the connection from the Supabase CLI's dry run", () => {
    expect(readConnection(SCRIPT)).toEqual({
      PGHOST: 'db.example.com',
      PGPORT: '5432',
      PGUSER: 'cli_login_postgres.abcdefghijklmnopqrst',
      PGPASSWORD: 'a"b$c=',
      PGDATABASE: 'postgres',
    });
  });

  it('names what is missing, without the password', () => {
    const script = SCRIPT.replace(/export PGHOST.*\n/, '');
    expect(() => readConnection(script)).toThrow(/^(?!.*b\$c).*no PGHOST/s);
  });
});

describe('runSql', () => {
  const root = path.join(import.meta.dirname, '../..');

  /** Plays the CLI's dry run, and psql with a program of Node.js. */
  async function fakePsql(program: string) {
    const real =
      await vi.importActual<typeof import('node:child_process')>(
        'node:child_process',
      );
    spawnSync.mockReturnValue({ status: 0, stdout: SCRIPT, stderr: '' });
    spawn.mockImplementation(() =>
      real.spawn(process.execPath, ['-e', program], {
        stdio: ['pipe', 'pipe', 'inherit'],
      }),
    );
  }

  afterEach(() => {
    spawn.mockReset();
    spawnSync.mockReset();
  });

  const ECHO = 'process.stdin.pipe(process.stdout)';

  it('sends the SQL and returns the output', async () => {
    await fakePsql(ECHO);
    await expect(
      runSql(root, 'local', ['begin;', Buffer.from('commit;')]),
    ).resolves.toBe('begin;commit;');
  });

  it('checks the server of a hosted project, and keeps the password out of the arguments', async () => {
    await fakePsql(ECHO);
    await runSql(root, 'abcdefghijklmnopqrst', ['select 1;']);

    const [, args, options] = spawn.mock.calls[0] as [
      string,
      string[],
      { env: Record<string, string> },
    ];
    expect(options.env).toMatchObject({
      PGPASSWORD: 'a"b$c=',
      PGSSLMODE: 'verify-ca',
      PGSSLROOTCERT: '/supabase-ca.crt',
    });
    expect(options.env.CA_CERTIFICATES).toContain('BEGIN CERTIFICATE');
    expect(args.join(' ')).toContain('--env CA_CERTIFICATES');
    expect(args.join(' ')).toContain(
      'sh -c printf %s "$CA_CERTIFICATES" > /supabase-ca.crt && exec psql "$@" psql --no-psqlrc',
    );
    expect(args.join(' ')).not.toMatch(/--volume|--mount/);
    expect(args.join(' ')).not.toContain('a"b$c=');
  });

  it('fails when psql does', async () => {
    await fakePsql('process.exit(3)');
    await expect(runSql(root, 'local', ['select 1/0;'])).rejects.toThrow(
      'psql failed',
    );
  });

  // psql exits with 0 then, since it can't know that a part is missing.
  it('fails when the SQL ends early', async () => {
    await fakePsql(ECHO);
    function* sql() {
      yield 'begin;';
      throw new Error('ENOENT: no data.sql');
    }
    await expect(runSql(root, 'local', sql())).rejects.toThrow(
      'not sent to its end',
    );
  });
});
