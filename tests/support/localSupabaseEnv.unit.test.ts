import { EventEmitter } from 'node:events';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const execFileSync = vi.fn();
const spawn = vi.fn();

vi.mock('node:child_process', () => ({
  execFileSync: (...args: unknown[]) => execFileSync(...args),
  spawn: (...args: unknown[]) => spawn(...args),
}));

import {
  ensureLocalSupabaseRunning,
  localSupabaseDbUrl,
  localSupabaseEnv,
} from './localSupabaseEnv';

function statusOutput(fields: Record<string, string>) {
  return JSON.stringify({
    DB_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
    ...fields,
  });
}

const npxMissingCli =
  'npm error npx canceled due to missing packages and no YES option: ["supabase@3.2.0"]';

describe('localSupabaseEnv', () => {
  beforeEach(() => {
    execFileSync.mockReset();
  });

  it('maps API_URL and PUBLISHABLE_KEY from supabase status to the Vite variables', () => {
    execFileSync.mockReturnValue(
      statusOutput({
        API_URL: 'http://127.0.0.1:54321',
        PUBLISHABLE_KEY: 'sb_publishable_local',
      }),
    );

    expect(localSupabaseEnv()).toEqual({
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_local',
    });
    expect(execFileSync).toHaveBeenCalledWith(
      'npx',
      ['--no-install', 'supabase', 'status', '-o', 'json'],
      expect.objectContaining({ encoding: 'utf8' }),
    );
  });

  it('accepts localhost as the host', () => {
    execFileSync.mockReturnValue(
      statusOutput({
        API_URL: 'http://localhost:54321',
        PUBLISHABLE_KEY: 'sb_publishable_local',
      }),
    );

    expect(localSupabaseEnv().VITE_SUPABASE_URL).toBe('http://localhost:54321');
  });

  it.each([
    'https://abcdefgh.supabase.co',
    'http://192.168.1.10:54321',
    'http://127.0.0.1.example.com:54321',
  ])('refuses the non-local host in %s', (apiUrl) => {
    execFileSync.mockReturnValue(
      statusOutput({ API_URL: apiUrl, PUBLISHABLE_KEY: 'sb_publishable_x' }),
    );

    expect(() => localSupabaseEnv()).toThrow(
      /refusing to run tests against a non-local Supabase/i,
    );
  });

  it('fails with a clear message when Supabase is not running', () => {
    execFileSync.mockImplementation(() => {
      throw new Error('Command failed: supabase status');
    });

    expect(() => localSupabaseEnv()).toThrow(
      /local Supabase is not running.*npx supabase start/is,
    );
  });

  it('tells you to run npm ci when the Supabase CLI is not installed', () => {
    execFileSync.mockImplementation(() => {
      throw Object.assign(new Error('Command failed: npx'), {
        stderr: npxMissingCli,
      });
    });

    expect(() => localSupabaseEnv()).toThrow(/not installed.*npm ci/is);
  });

  it('fails with a clear message when the status lacks the publishable key', () => {
    execFileSync.mockReturnValue(
      statusOutput({ API_URL: 'http://127.0.0.1:54321' }),
    );

    expect(() => localSupabaseEnv()).toThrow(/PUBLISHABLE_KEY/);
  });
});

describe('localSupabaseDbUrl', () => {
  beforeEach(() => {
    execFileSync.mockReset();
  });

  it('returns DB_URL from supabase status', () => {
    execFileSync.mockReturnValue(statusOutput({}));

    expect(localSupabaseDbUrl()).toBe(
      'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
    );
    expect(execFileSync).toHaveBeenCalledWith(
      'npx',
      ['--no-install', 'supabase', 'status', '-o', 'json'],
      expect.objectContaining({ encoding: 'utf8' }),
    );
  });

  it('accepts localhost as the host', () => {
    execFileSync.mockReturnValue(
      statusOutput({
        DB_URL: 'postgresql://postgres:postgres@localhost:54322/postgres',
      }),
    );

    expect(localSupabaseDbUrl()).toContain('@localhost:');
  });

  it.each([
    'postgresql://postgres:secret@db.abcdefgh.supabase.co:5432/postgres',
    'postgresql://postgres:postgres@192.168.1.10:54322/postgres',
    'postgresql://postgres:postgres@127.0.0.1.example.com:54322/postgres',
  ])('refuses the non-local host in %s', (dbUrl) => {
    execFileSync.mockReturnValue(statusOutput({ DB_URL: dbUrl }));

    expect(() => localSupabaseDbUrl()).toThrow(
      /refusing to run tests against a non-local Supabase/i,
    );
  });

  it('fails with a clear message when the status lacks DB_URL', () => {
    execFileSync.mockReturnValue(JSON.stringify({}));

    expect(() => localSupabaseDbUrl()).toThrow(/DB_URL/);
  });

  it('fails with a clear message when Supabase is not running', () => {
    execFileSync.mockImplementation(() => {
      throw new Error('Command failed: supabase status');
    });

    expect(() => localSupabaseDbUrl()).toThrow(
      /local Supabase is not running.*npx supabase start/is,
    );
  });
});

describe('ensureLocalSupabaseRunning', () => {
  beforeEach(() => {
    execFileSync.mockReset();
    spawn.mockReset();
    vi.restoreAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
  });

  function supabaseIsDown() {
    execFileSync.mockImplementation(() => {
      throw Object.assign(new Error('Command failed: supabase status'), {
        stderr: 'No such container: supabase_db_ricochet-app\nTry rerunning',
      });
    });
  }

  // `supabase start` as a child process that prints, then exits.
  function startExits(
    code: number,
    { stdout = '', stderr = '' }: { stdout?: string; stderr?: string } = {},
  ) {
    spawn.mockImplementation(() => {
      const child = Object.assign(new EventEmitter(), {
        stdout: new EventEmitter(),
        stderr: new EventEmitter(),
      });
      queueMicrotask(() => {
        if (stdout) child.stdout.emit('data', Buffer.from(stdout));
        if (stderr) child.stderr.emit('data', Buffer.from(stderr));
        child.emit('close', code, null);
      });
      return child;
    });
  }

  it('does not start Supabase when it is already running', async () => {
    execFileSync.mockReturnValue(
      statusOutput({
        API_URL: 'http://127.0.0.1:54321',
        PUBLISHABLE_KEY: 'sb_publishable_local',
      }),
    );

    await ensureLocalSupabaseRunning();

    expect(spawn).not.toHaveBeenCalled();
  });

  it('starts Supabase when it is not running and passes its output on', async () => {
    supabaseIsDown();
    startExits(0, { stdout: 'Started.', stderr: 'Starting database...' });

    await ensureLocalSupabaseRunning();

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining(
        '(supabase status: No such container: supabase_db_ricochet-app)',
      ),
    );
    expect(spawn).toHaveBeenCalledWith(
      'npx',
      ['--no-install', 'supabase', 'start'],
      { stdio: ['inherit', 'pipe', 'pipe'] },
    );
    expect(process.stdout.write).toHaveBeenCalledWith(Buffer.from('Started.'));
    expect(process.stderr.write).toHaveBeenCalledWith(
      Buffer.from('Starting database...'),
    );
  });

  it.each([
    {
      when: "the CLI's error follows them",
      cliError: 'No such container: supabase_db_ricochet-app\n',
      reason: 'No such container: supabase_db_ricochet-app',
    },
    {
      when: 'nothing follows them',
      cliError: '',
      reason: 'Command failed: supabase status',
    },
  ])(
    'does not quote an npm notice as the reason when $when',
    async ({ cliError, reason }) => {
      execFileSync.mockImplementation(() => {
        throw Object.assign(new Error('Command failed: supabase status'), {
          stderr: `npm notice run npx\nnpm notice run 'supabase' status -o json\n${cliError}`,
        });
      });
      startExits(0);

      await ensureLocalSupabaseRunning();

      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining(`(supabase status: ${reason})`),
      );
    },
  );

  // Docker's wordings, on the streams the CLI prints them to (startSupabase).
  it.each([
    {
      holder: 'a process or connection',
      stderr:
        'failed to start docker container "supabase_db_x": Error response from daemon: driver failed programming external connectivity on endpoint supabase_db_x (0fc3): failed to bind host port 0.0.0.0:54524/tcp: address already in use\n',
    },
    {
      holder: 'a process or connection, in JSON',
      stdout:
        '{"_tag":"Error","error":{"code":"ContainerStartError","message":"failed to bind host port [::]:54524/tcp: address already in use\\nfailed to start containers: ee9b"}}\n',
    },
    {
      holder: 'a process or connection, on Docker 28',
      stderr:
        'failed to bind host port for 0.0.0.0:54524:172.18.0.2:5432/tcp: address already in use\n',
    },
  ])('names the port held by $holder', async ({ stdout, stderr }) => {
    supabaseIsDown();
    startExits(1, { stdout, stderr });

    await expect(ensureLocalSupabaseRunning()).rejects.toThrow(
      /could not start the local Supabase: port 54524 is in use.*another process or connection holds it/is,
    );
  });

  it('says to stop the container that holds the port', async () => {
    supabaseIsDown();
    startExits(1, {
      stderr:
        'Error response from daemon: Bind for 0.0.0.0:54524 failed: port is already allocated\n',
    });

    await expect(ensureLocalSupabaseRunning()).rejects.toThrow(
      /could not start the local Supabase: port 54524 is in use\. Another container holds it: stop it \(`docker ps` names it\)/i,
    );
  });

  it('fails with a clear message when Supabase cannot be started', async () => {
    supabaseIsDown();
    startExits(1, { stderr: 'Cannot connect to the Docker daemon' });

    await expect(ensureLocalSupabaseRunning()).rejects.toThrow(
      /could not start the local Supabase\. .*check that Docker is running/is,
    );
  });

  it('fails with the same message when npx cannot be run', async () => {
    supabaseIsDown();
    spawn.mockImplementation(() => {
      const child = Object.assign(new EventEmitter(), {
        stdout: new EventEmitter(),
        stderr: new EventEmitter(),
      });
      queueMicrotask(() => child.emit('error', new Error('spawn npx ENOENT')));
      return child;
    });

    await expect(ensureLocalSupabaseRunning()).rejects.toThrow(
      /check that Docker is running/i,
    );
  });

  it('does not try to start Supabase when the CLI is not installed', async () => {
    execFileSync.mockImplementation(() => {
      throw Object.assign(new Error('Command failed: npx'), {
        stderr: npxMissingCli,
      });
    });

    await expect(ensureLocalSupabaseRunning()).rejects.toThrow(
      /not installed.*npm ci/is,
    );
    expect(spawn).not.toHaveBeenCalled();
  });
});
