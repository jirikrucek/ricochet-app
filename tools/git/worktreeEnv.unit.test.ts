import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import {
  configPorts,
  configProjectId,
  e2ePort,
  freeSlot,
  MAX_SLOT,
  parseWorktreeList,
  readWorktreeEnv,
  slotOf,
  stoppableProjectId,
  WORKTREE_ENV_FILE,
  worktreeEnv,
  worktreeEnvFile,
  worktreeEnvLocal,
  worktreeFolder,
  worktreeProjectId,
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

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

function checkout(envFile?: string) {
  const root = mkdtempSync(path.join(tmpdir(), 'worktree-env-'));
  roots.push(root);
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
      WORKTREE_SLOT: '2',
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

describe('readWorktreeEnv', () => {
  it('reads back the settings worktreeEnvFile writes', () => {
    const env = worktreeEnv(configToml, 'x', 4);
    expect(readWorktreeEnv(checkout(worktreeEnvFile(env)))).toEqual(env);
  });

  it('finds nothing in a checkout without the file', () => {
    expect(readWorktreeEnv(checkout())).toBeUndefined();
  });
});

describe('configProjectId', () => {
  it('reads project_id', () => {
    expect(configProjectId(configToml)).toBe('ricochet-app');
    expect(configProjectId('[api]\nport = 1\n')).toBeUndefined();
  });
});

describe('worktreeFolder', () => {
  it('names a sibling of the main checkout after the branch', () => {
    expect(worktreeFolder('/workspaces/ricochet-app', 'chore/407-x y')).toBe(
      '/workspaces/ricochet-app-chore-407-x-y',
    );
  });
});

describe('worktreeProjectId', () => {
  it("is the folder's name when the Supabase CLI keeps it whole", () => {
    expect(worktreeProjectId('/w/ricochet-app-chore-1-short')).toBe(
      'ricochet-app-chore-1-short',
    );
  });

  it('keeps two long names with the same start apart within 40 characters', () => {
    const a = worktreeProjectId(
      '/w/ricochet-app-feature-123-player-list-filters-a',
    );
    const b = worktreeProjectId(
      '/w/ricochet-app-feature-123-player-list-filters-b',
    );
    expect(a).toHaveLength(40);
    expect(b).toHaveLength(40);
    expect(a.slice(0, 31)).toBe('ricochet-app-feature-123-player');
    expect(a).not.toBe(b);
  });
});

describe('parseWorktreeList', () => {
  it('reads each worktree and its branch, the main one first', () => {
    const porcelain = [
      'worktree /w/app\nHEAD 1\nbranch refs/heads/main',
      'worktree /w/app-a\nHEAD 2\nbranch refs/heads/chore/1-a',
      'worktree /w/app-b\nHEAD 3\ndetached',
      '',
    ].join('\n\n');
    expect(parseWorktreeList(porcelain)).toEqual([
      { path: '/w/app', branch: 'main' },
      { path: '/w/app-a', branch: 'chore/1-a' },
      { path: '/w/app-b', branch: undefined },
    ]);
  });
});

describe('stoppableProjectId', () => {
  const env = { SUPABASE_PROJECT_ID: 'app-a' };

  it("stops the project named after the worktree's folder", () => {
    expect(stoppableProjectId(env, '/w/app-a', 'app')).toBe('app-a');
  });

  it('stops a long folder name by its shortened project ID', () => {
    const folder = '/w/ricochet-app-feature-123-player-list-filters-a';
    const projectId = worktreeProjectId(folder);
    expect(
      stoppableProjectId({ SUPABASE_PROJECT_ID: projectId }, folder, 'app'),
    ).toBe(projectId);
  });

  it("never stops another worktree's or the main checkout's project", () => {
    expect(stoppableProjectId(env, '/w/app-b', 'app')).toBeUndefined();
    expect(
      stoppableProjectId({ SUPABASE_PROJECT_ID: 'app' }, '/w/app', 'app'),
    ).toBeUndefined();
    expect(stoppableProjectId(undefined, '/w/app-a', 'app')).toBeUndefined();
  });
});

describe('worktreeEnvLocal', () => {
  it("moves a local API URL to the worktree's port and keeps the rest", () => {
    const envLocal = [
      'VITE_SUPABASE_URL=http://127.0.0.1:54321',
      'OTHER=http://localhost:54321/x',
      'REMOTE=https://abc.supabase.co',
      'DB=postgresql://127.0.0.1:543210',
    ].join('\n');
    expect(worktreeEnvLocal(envLocal, 54321, 54421)).toBe(
      [
        'VITE_SUPABASE_URL=http://127.0.0.1:54421',
        'OTHER=http://localhost:54421/x',
        'REMOTE=https://abc.supabase.co',
        'DB=postgresql://127.0.0.1:543210',
      ].join('\n'),
    );
  });
});
