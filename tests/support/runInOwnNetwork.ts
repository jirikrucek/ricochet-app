import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { localSupabaseEnv } from './localSupabaseEnv.ts';
import { inOwnNetwork, ownNetworkFailure, relay } from './ownNetwork.ts';

// Runs the command given as arguments, Playwright, in a network of its own
// (see ownNetwork.ts), with the local Supabase API at its usual address. Where
// the machine can't make one, the command runs in the machine's network.
//
// It starts itself again inside the new network, with INSIDE as the first
// argument, to open the inner end of the relay to the Supabase API.
const INSIDE = '--inside';
const LOOPBACK = '127.0.0.1';

function run([command, ...args]: string[]): Promise<number> {
  const child = spawn(command, args, { stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => child.kill(signal));
  }
  return new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

async function runInside([socket, port, ...command]: string[]) {
  await relay({ host: LOOPBACK, port: Number(port) }, { path: socket });
  return run(command);
}

async function runOutside(command: string[]) {
  const failure = ownNetworkFailure();
  if (failure !== undefined) {
    console.log(
      `Running in the machine's network: a Docker container that starts or stops can fail a test with net::ERR_NETWORK_CHANGED (${failure}).`,
    );
    return run(command);
  }
  const { hostname, port } = new URL(localSupabaseEnv().VITE_SUPABASE_URL);
  const folder = mkdtempSync(path.join(os.tmpdir(), 'e2e-network-'));
  try {
    const socket = path.join(folder, 'supabase.sock');
    await relay({ path: socket }, { host: hostname, port: Number(port) });
    return await run(
      inOwnNetwork([
        process.execPath,
        import.meta.filename,
        INSIDE,
        socket,
        port,
        ...command,
      ]),
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
try {
  process.exit(
    args[0] === INSIDE
      ? await runInside(args.slice(1))
      : await runOutside(args),
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
