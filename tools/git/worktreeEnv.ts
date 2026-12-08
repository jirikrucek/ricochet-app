// The settings that give a git worktree its own local Supabase stack and E2E
// port, so `npm run verify` can run in several worktrees at once
// (docs/guides/testing-guide.md#worktrees). `npm run worktree:add` writes
// them to the worktree's gitignored supabase/.env.local, which the Supabase
// CLI loads on every command run in that checkout: `supabase start`,
// `supabase status` (and so tests/support/localSupabaseEnv.ts) and
// `supabase db reset` all reach the worktree's own stack. The main checkout
// has no such file, so it keeps the `project_id` and ports of
// supabase/config.toml and E2E port 4173.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

export const WORKTREE_ENV_FILE = 'supabase/.env.local';
export const MAX_SLOT = 9;

const DEFAULT_E2E_PORT = 4173;
// Supabase ports move by a hundred per slot, so config.toml's 54320-54329
// block stays whole and never meets another slot's.
const SUPABASE_PORT_STEP = 100;

/**
 * Every port set in supabase/config.toml, keyed by the environment variable
 * the Supabase CLI reads to override it: `SUPABASE_` and the key's TOML path
 * in upper case, dots as underscores (`[db] shadow_port` is
 * `SUPABASE_DB_SHADOW_PORT`).
 */
export function configPorts(configToml: string): Record<string, number> {
  const ports: Record<string, number> = {};
  let section = '';
  for (const line of configToml.split('\n')) {
    const header = /^\s*\[([\w.]+)\]\s*$/.exec(line);
    if (header) {
      section = header[1];
      continue;
    }
    const port = /^\s*(\w*port)\s*=\s*(\d+)\s*$/.exec(line);
    if (port) {
      const key = `${section}.${port[1]}`.toUpperCase().replaceAll('.', '_');
      ports[`SUPABASE_${key}`] = Number(port[2]);
    }
  }
  return ports;
}

/** The settings of the worktree in `slot` (1 to MAX_SLOT). */
export function worktreeEnv(
  configToml: string,
  projectId: string,
  slot: number,
): Record<string, string> {
  if (!Number.isInteger(slot) || slot < 1 || slot > MAX_SLOT) {
    throw new Error(`A worktree slot is 1 to ${MAX_SLOT}, not ${slot}.`);
  }
  const ports = Object.entries(configPorts(configToml)).map(([name, port]) => [
    name,
    String(port + slot * SUPABASE_PORT_STEP),
  ]);
  return {
    SUPABASE_PROJECT_ID: projectId,
    ...Object.fromEntries(ports),
    E2E_PORT: String(DEFAULT_E2E_PORT + slot),
  };
}

/** The slot a worktree's settings were made for. */
export function slotOf(env: Record<string, string>): number | undefined {
  const port = Number(env.E2E_PORT);
  return Number.isInteger(port) ? port - DEFAULT_E2E_PORT : undefined;
}

/** The lowest slot no other worktree uses. */
export function freeSlot(used: Iterable<number | undefined>): number {
  const taken = new Set(used);
  for (let slot = 1; slot <= MAX_SLOT; slot++) {
    if (!taken.has(slot)) return slot;
  }
  throw new Error(
    `All ${MAX_SLOT} worktree slots are in use. Remove a worktree with \`npm run worktree:remove\` first.`,
  );
}

/** The settings in a checkout's supabase/.env.local, if it has the file. */
export function readWorktreeEnv(
  root: string,
): Record<string, string> | undefined {
  const file = path.join(root, WORKTREE_ENV_FILE);
  if (!existsSync(file)) return undefined;
  return parseEnv(readFileSync(file, 'utf8')) as Record<string, string>;
}

/**
 * The port `test:e2e` serves the app on: `E2E_PORT` from the environment,
 * else the checkout's worktree settings, else 4173.
 */
export function e2ePort(
  root: string,
  env: NodeJS.ProcessEnv = process.env,
): number {
  return Number(
    env.E2E_PORT ?? readWorktreeEnv(root)?.E2E_PORT ?? DEFAULT_E2E_PORT,
  );
}
