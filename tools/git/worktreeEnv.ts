// The settings that give a git worktree its own local Supabase stack and E2E
// port, kept in its gitignored supabase/.env.local, and the rules
// `npm run worktree:add` and `worktree:remove` follow
// (docs/guides/testing-guide.md#worktrees).
import { createHash } from 'node:crypto';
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
    WORKTREE_SLOT: String(slot),
    SUPABASE_PROJECT_ID: projectId,
    ...Object.fromEntries(ports),
    E2E_PORT: String(DEFAULT_E2E_PORT + slot),
  };
}

/** The slot a worktree's settings were made for. */
export function slotOf(env: Record<string, string>): number | undefined {
  const slot = Number(env.WORKTREE_SLOT);
  return Number.isInteger(slot) ? slot : undefined;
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

/** The text of a worktree's supabase/.env.local. */
export function worktreeEnvFile(env: Record<string, string>): string {
  return [
    "# This worktree's own local Supabase stack and E2E port, written by",
    '# `npm run worktree:add` (docs/guides/testing-guide.md#worktrees).',
    ...Object.entries(env).map(([key, value]) => `${key}=${value}`),
    '',
  ].join('\n');
}

/** `project_id` in supabase/config.toml. */
export function configProjectId(configToml: string): string | undefined {
  return /^project_id\s*=\s*"([^"]+)"/m.exec(configToml)?.[1];
}

/** The folder, beside the main checkout, of the worktree for `branch`. */
export function worktreeFolder(mainPath: string, branch: string): string {
  const name = `${path.basename(mainPath)}-${branch.replace(/[^\w.-]+/g, '-')}`;
  return path.join(path.dirname(mainPath), name);
}

// The Supabase CLI cuts a project ID to its first 40 characters, so two
// long folder names with the same start would share one stack.
const MAX_PROJECT_ID_LENGTH = 40;

/**
 * The Supabase project ID of the worktree in `folder`, which names the
 * stack's Docker containers and volumes: the folder's name, or, when that is
 * too long for the CLI, its start and a hash of all of it.
 */
export function worktreeProjectId(folder: string): string {
  const name = path.basename(folder);
  if (name.length <= MAX_PROJECT_ID_LENGTH) return name;
  const hash = createHash('sha256').update(name).digest('hex').slice(0, 8);
  return `${name.slice(0, MAX_PROJECT_ID_LENGTH - hash.length - 1)}-${hash}`;
}

export type Worktree = { path: string; branch?: string };

/** The worktrees `git worktree list --porcelain` prints, the main one first. */
export function parseWorktreeList(porcelain: string): Worktree[] {
  return porcelain
    .trim()
    .split('\n\n')
    .map((entry) => {
      const lines = entry.split('\n');
      const field = (name: string) =>
        lines
          .find((line) => line.startsWith(`${name} `))
          ?.slice(name.length + 1);
      return {
        path: field('worktree') ?? '',
        branch: field('branch')?.replace(/^refs\/heads\//, ''),
      };
    });
}

/**
 * The Supabase project `worktree:remove` stops and deletes the volumes of:
 * the one `worktree:add` derived from the worktree's folder, never another
 * worktree's or the main checkout's, even from a hand-edited env file.
 */
export function stoppableProjectId(
  env: Record<string, string> | undefined,
  folder: string,
  mainProjectId: string | undefined,
): string | undefined {
  const projectId = env?.SUPABASE_PROJECT_ID;
  return projectId === worktreeProjectId(folder) && projectId !== mainProjectId
    ? projectId
    : undefined;
}

/**
 * The main checkout's .env.local for a worktree: a URL of the main
 * checkout's local Supabase API moves to the worktree's port, so
 * `npm run dev` there reaches the worktree's stack. Local stacks share the
 * CLI's default keys, so the keys stay.
 */
export function worktreeEnvLocal(
  envLocal: string,
  mainApiPort: number,
  worktreeApiPort: number,
): string {
  return envLocal.replace(
    new RegExp(`(//(?:127\\.0\\.0\\.1|localhost)):${mainApiPort}\\b`, 'g'),
    `$1:${worktreeApiPort}`,
  );
}
