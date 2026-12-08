import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  configPorts,
  e2ePort,
  freeSlot,
  MAX_SLOT,
  readWorktreeEnv,
  slotOf,
  WORKTREE_ENV_FILE,
  worktreeEnv,
} from './worktreeEnv';

const configToml = `project_id = "ricochet-app"

[api]
port = 54321

[db]
port = 54322
shadow_port = 54320

[db.pooler]
enabled = false
port = 54329

[auth.email]
# port = 587

[edge_runtime]
inspector_port = 8083
`;

function checkout(envFile?: string) {
  const root = mkdtempSync(path.join(tmpdir(), 'worktree-env-'));
  if (envFile !== undefined) {
    mkdirSync(path.join(root, 'supabase'));
    writeFileSync(path.join(root, WORKTREE_ENV_FILE), envFile);
  }
  return root;
}

describe('configPorts', () => {
  it('names each set port by the variable the Supabase CLI overrides it with', () => {
    expect(configPorts(configToml)).toEqual({
      SUPABASE_API_PORT: 54321,
      SUPABASE_DB_PORT: 54322,
      SUPABASE_DB_SHADOW_PORT: 54320,
      SUPABASE_DB_POOLER_PORT: 54329,
      SUPABASE_EDGE_RUNTIME_INSPECTOR_PORT: 8083,
    });
  });

  it('finds the API and database ports in the real supabase/config.toml', () => {
    const real = readFileSync(
      path.resolve(import.meta.dirname, '../../supabase/config.toml'),
      'utf8',
    );
    expect(configPorts(real)).toMatchObject({
      SUPABASE_API_PORT: 54321,
      SUPABASE_DB_PORT: 54322,
    });
  });
});

describe('worktreeEnv', () => {
  it('gives the slot its own project ID, Supabase ports and E2E port', () => {
    expect(worktreeEnv(configToml, 'ricochet-app-chore-1-x', 2)).toEqual({
      SUPABASE_PROJECT_ID: 'ricochet-app-chore-1-x',
      SUPABASE_API_PORT: '54521',
      SUPABASE_DB_PORT: '54522',
      SUPABASE_DB_SHADOW_PORT: '54520',
      SUPABASE_DB_POOLER_PORT: '54529',
      SUPABASE_EDGE_RUNTIME_INSPECTOR_PORT: '8283',
      E2E_PORT: '4175',
    });
  });

  it('rejects a slot outside 1 to MAX_SLOT', () => {
    expect(() => worktreeEnv(configToml, 'x', 0)).toThrow(/slot/);
    expect(() => worktreeEnv(configToml, 'x', MAX_SLOT + 1)).toThrow(/slot/);
  });

  it('records the slot it was made for', () => {
    expect(slotOf(worktreeEnv(configToml, 'x', 3))).toBe(3);
    expect(slotOf({})).toBeUndefined();
  });
});

describe('freeSlot', () => {
  it('takes the lowest slot no worktree uses', () => {
    expect(freeSlot([])).toBe(1);
    expect(freeSlot([1, undefined, 3])).toBe(2);
  });

  it('fails when every slot is taken', () => {
    const all = Array.from({ length: MAX_SLOT }, (_, index) => index + 1);
    expect(() => freeSlot(all)).toThrow(/worktree:remove/);
  });
});

describe('e2ePort', () => {
  it('uses 4173 in a checkout without worktree settings', () => {
    expect(readWorktreeEnv(checkout())).toBeUndefined();
    expect(e2ePort(checkout(), {})).toBe(4173);
  });

  it("uses the worktree's port from its settings", () => {
    expect(e2ePort(checkout('# comment\nE2E_PORT=4175\n'), {})).toBe(4175);
  });

  it('lets E2E_PORT in the environment win', () => {
    expect(e2ePort(checkout('E2E_PORT=4175\n'), { E2E_PORT: '5000' })).toBe(
      5000,
    );
  });
});
