// Runs SQL in a Supabase database with psql in a container, for
// `npm run supabase:restore` (restoreBackup.ts).
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { type AddressInfo, connect, createServer } from 'node:net';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import { pipeline } from 'node:stream/promises';

import { PROJECT_REFS, supabaseCli } from './databaseBackup.ts';

// The major version of supabase/config.toml. The restore by hand in the Backup
// Guide names the same image and checks the same certificate: change both
// together.
const POSTGRES_IMAGE =
  'postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325';

const CERTIFICATE = '/supabase-ca.crt';
const CA_CERTIFICATES = readFileSync(
  path.join(import.meta.dirname, 'supabase-ca.crt'),
  'utf8',
);

// Writes the certificates in the container instead of mounting their file:
// Docker Desktop mounts only the folders it is set to share.
const PSQL = `printf %s "$CA_CERTIFICATES" > ${CERTIFICATE} && exec psql "$@"`;

/** The `PG…` variables that a script of `supabase db dump --dry-run` exports. */
export function readConnection(script: string): Record<string, string> {
  const variables = Object.fromEntries(
    [...script.matchAll(/^export (PG[A-Z]+)="(.*)"$/gm)].map(
      ([, name, value]) => [name, value],
    ),
  );
  for (const name of ['PGHOST', 'PGPORT', 'PGUSER', 'PGPASSWORD']) {
    // Never the script itself: it holds the password.
    if (!variables[name]) {
      throw new Error(`The Supabase CLI gave no ${name} for the database.`);
    }
  }
  return variables;
}

/**
 * How to connect to a project's database. As for a backup, the login of
 * `supabase login` is enough: the CLI creates a login role that works for a few
 * minutes, and its dry run prints that role's connection.
 */
function connectionOf(root: string, project: string): Record<string, string> {
  const remote = project === PROJECT_REFS.local ? [] : [`--remote=${project}`];
  const { status, stdout, stderr } = spawnSync(
    'npx',
    [...supabaseCli(root), 'db', 'dump', '--dry-run', ...remote],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  if (status !== 0) {
    throw new Error(`Could not connect to the project ${project}.\n${stderr}`);
  }
  const connection = readConnection(stdout);
  return remote.length > 0
    ? // As the CLI does for a dump. Not verify-full, which compares the host's
      // name: psql connects to the relay's.
      { ...connection, PGSSLMODE: 'verify-ca', PGSSLROOTCERT: CERTIFICATE }
    : connection;
}

/**
 * Passes connections on to the database. A project's own address has only
 * IPv6, which this machine may reach when a container doesn't.
 */
async function relayTo(host: string, port: number) {
  const relay = createServer((client) => {
    const database = connect({ host, port });
    client.pipe(database).pipe(client);
    client.on('error', () => database.destroy());
    database.on('error', (error: NodeJS.ErrnoException) => {
      // psql only learns that its connection to the relay ended. The message is
      // empty when the host has several addresses and each failed.
      const reason = error.message || error.code;
      console.error(`The connection to ${host} failed: ${reason}`);
      client.destroy();
    });
  });
  // Containers reach the loopback address on Docker Desktop, but not on Linux,
  // where only the local stack is restored.
  relay.listen(0, process.platform === 'darwin' ? '127.0.0.1' : '0.0.0.0');
  await once(relay, 'listening');
  return relay;
}

/** Runs the SQL with psql, stopping at the first error, and returns its output. */
export async function runSql(
  root: string,
  project: string,
  sql: Iterable<string | Buffer>,
  variables: string[] = [],
): Promise<string> {
  const connection = connectionOf(root, project);
  const relay = await relayTo(connection.PGHOST, Number(connection.PGPORT));
  const environment: Record<string, string> = {
    ...connection,
    PGHOST: 'host.docker.internal',
    PGPORT: String((relay.address() as AddressInfo).port),
    CA_CERTIFICATES,
  };
  try {
    const psql = spawn(
      'docker',
      [
        ...['run', '--rm', '--interactive'],
        '--add-host=host.docker.internal:host-gateway',
        // Only the names, so the password shows in no list of processes.
        ...Object.keys(environment).flatMap((name) => ['--env', name]),
        ...[POSTGRES_IMAGE, 'sh', '-c', PSQL, 'psql', '--no-psqlrc', '--quiet'],
        ...['--tuples-only', '--no-align', '--file=-'],
        ...['ON_ERROR_STOP=1', ...variables].map((set) => `--set=${set}`),
      ],
      {
        env: { ...process.env, ...environment },
        stdio: ['pipe', 'pipe', 'inherit'],
      },
    );
    let inputError: unknown;
    const [output, [status]] = await Promise.all([
      text(psql.stdout),
      once(psql, 'close'),
      pipeline(sql, psql.stdin).catch((error: unknown) => {
        inputError = error;
      }),
    ]);
    // psql stops reading at the first error, so its exit code comes first. When
    // it is 0, psql took the part of the SQL it got for all of it.
    if (status !== 0) throw new Error('psql failed.');
    if (inputError) {
      throw new Error('The SQL was not sent to its end.', {
        cause: inputError,
      });
    }
    return output;
  } finally {
    relay.close();
  }
}
