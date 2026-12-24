import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { configPorts, MAX_SLOT, worktreeEnv } from '../tools/git/worktreeEnv';
import { readJsonc } from './jsonc';
import { findRepoRoot } from './repoRoot';

// An outbound connection that Linux gives a port of the local Supabase keeps
// the stack from starting (#639), so the dev container reserves those ports.
const root = findRepoRoot(import.meta.dirname);

// Linux's default net.ipv4.ip_local_port_range starts here, so it never picks
// a lower port by itself.
const FIRST_PICKED_PORT = 32768;
const SYSCTL = 'net.ipv4.ip_local_reserved_ports=';

function reservedRanges() {
  const { runArgs } = readJsonc(
    path.join(root, '.devcontainer/devcontainer.json'),
  ) as { runArgs: string[] };
  const sysctl = runArgs.find(
    (arg, index) => runArgs[index - 1] === '--sysctl' && arg.startsWith(SYSCTL),
  );
  return (sysctl?.slice(SYSCTL.length).split(',') ?? []).map((range) => {
    const [first, last = first] = range.split('-').map(Number);
    return { first, last };
  });
}

function supabasePorts() {
  const configToml = readFileSync(
    path.join(root, 'supabase/config.toml'),
    'utf8',
  );
  const mainPorts = configPorts(configToml);
  const slotPorts = Array.from({ length: MAX_SLOT }, (_, index) => {
    const env = worktreeEnv(configToml, 'x', index + 1);
    return Object.keys(mainPorts).map((name) => Number(env[name]));
  });
  return [...Object.values(mainPorts), ...slotPorts.flat()];
}

describe('the dev container reserves the local Supabase ports', () => {
  it('reserves every port of every checkout that Linux could pick', () => {
    const reserved = reservedRanges();
    const picked = supabasePorts().filter((port) => port >= FIRST_PICKED_PORT);

    expect(picked.length).toBeGreaterThan(0);
    expect(
      picked.filter(
        (port) =>
          !reserved.some(({ first, last }) => port >= first && port <= last),
      ),
    ).toEqual([]);
  });
});
