import { describe, expect, it } from 'vitest';

import { blockedAction, type Host, hookOutput } from './mergeAndDiscard.ts';
import { hostedSupabaseAction, productionDataPath, supabaseArgs } from './productionData.ts';

const CWD = '/repo';
const host: Host = {
  exists: () => false,
  readFile(file) {
    throw new Error(`ENOENT: ${file}`);
  },
};
const blocked = (command: string) => blockedAction(command, CWD, host);

const LOCAL_URL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

// Each Supabase CLI command form that reaches a hosted project (issue #564).
const HOSTED = [
  "npx supabase db query --linked 'select 1'",
  "npx supabase db query --remote 'select 1'",
  'npx supabase db query -f ./x.sql --remote',
  'npx supabase db query --remote=abcdefghijklmnopqrst --read-only "select 1"',
  'npx supabase db query --remote=preview-branch "select 1"',
  'npx supabase db query --remote=postgresql://postgres:pw@db.abcdefghijklmnopqrst.supabase.co:5432/postgres "select 1"',
  'npx supabase db query --remote= "select 1"',
  'npx supabase db dump --remote',
  'npx supabase gen types --lang typescript --remote',
  'npx supabase migration list --linked',
  'npx supabase inspect db locks --remote',
  'npx supabase db push',
  'npx supabase db push --remote',
  'npx supabase db push --local',
  'npx supabase link --project-ref abcdefghijklmnopqrst',
  'npx --no-install supabase db push',
  'npx -y supabase@3.6.0 link',
  'npx --package supabase supabase db push',
  'supabase db push',
  'node_modules/.bin/supabase db query --remote "select 1"',
  'npm exec -- supabase db push',
  'npm x supabase -- link',
  'pnpm supabase db push',
  'pnpm dlx supabase link',
  'yarn supabase db query --remote "select 1"',
  'bunx supabase db push',
  'npx supabase --workdir . db push',
  'npx supabase -o json db query --remote "select 1"',
  'SUPABASE_YES=1 env npx supabase db push',
];

// Each command naming a path under supabase/data/.
const DATA_READS = [
  'cat supabase/data/players.sql',
  'cat ./supabase/data/players.sql',
  'cat /repo/supabase/data/players.sql',
  'ls supabase/data',
  'ls supabase/data/',
  'head -n 5 < supabase/data/players.sql',
  'grep -r x supabase/data/',
  'cd supabase && cat data/players.sql',
  'cd supabase/data && ls',
  'cd /repo/supabase/data',
  'cat ../repo/supabase/data/players.sql',
  'git -C . add -f supabase/data/players.sql',
  'npx supabase db query -f ./supabase/data/players.sql',
  'npx supabase db query --file=./supabase/data/players.sql',
  'gh api repos/o/r/issues -F body=@supabase/data/players.md',
  'echo "$(< supabase/data/players.sql)"',
  'cp supabase/data/players.sql /tmp/x',
];

const ALLOWED = [
  `npx supabase db query --remote=${LOCAL_URL} --read-only -o json 'select 1'`,
  'npx supabase db query --remote=postgresql://postgres:postgres@localhost:54322/postgres "select 1"',
  "npx supabase db query 'select 1'",
  'npx supabase db reset',
  'npx supabase start',
  'npx supabase status -o json',
  'npx supabase migration new add_players',
  "npx supabase db query 'select -- --remote'",
  'npm run test:integration',
  'npm install',
  'cat supabase/seed.sql',
  'ls supabase',
  'cat supabase/migrations/20261019_players.sql',
  'cat supabase/database.sql',
  'git commit -m "chore: keep agents out of supabase/data"',
  'cat <<EOF > notes.md\nsupabase/data/ is gitignored\nEOF',
  'echo hi 2>&1 >&2',
];

describe('supabaseArgs', () => {
  it('finds the CLI past a package runner', () => {
    expect(supabaseArgs(['npx', '--no-install', 'supabase', 'db', 'push'])).toEqual([
      'db',
      'push',
    ]);
    expect(supabaseArgs(['npm', 'exec', '--', 'supabase', 'link'])).toEqual(['link']);
    expect(supabaseArgs(['supabase', 'start'])).toEqual(['start']);
  });

  it('ignores a runner that runs another package', () => {
    expect(supabaseArgs(['npx', 'prettier', 'supabase'])).toBeUndefined();
    expect(supabaseArgs(['npm', 'run', 'supabase'])).toBeUndefined();
    expect(supabaseArgs(['git', 'supabase'])).toBeUndefined();
  });
});

describe('hostedSupabaseAction', () => {
  it('allows a --remote URL on this machine only', () => {
    expect(hostedSupabaseAction(['db', 'query', `--remote=${LOCAL_URL}`])).toBeUndefined();
    expect(hostedSupabaseAction(['db', 'query', '--remote=localhost:54322'])).toBeDefined();
  });
});

describe('productionDataPath', () => {
  it('resolves each word from the folder', () => {
    expect(productionDataPath(['cat', 'data/x.sql'], '/repo/supabase')).toBe('data/x.sql');
    expect(productionDataPath(['cat', 'data/x.sql'], '/repo')).toBeUndefined();
  });
});

describe('blockedAction', () => {
  it.each(HOSTED)('denies a command on a hosted project: %s', (command) => {
    expect(blocked(command)).toBeDefined();
  });

  it.each(DATA_READS)('denies a command on production data: %s', (command) => {
    expect(blocked(command)).toBeDefined();
  });

  it.each([...HOSTED, ...DATA_READS])('denies it inside bash -c: %s', (command) => {
    expect(blocked(`bash -lc '${command.replaceAll("'", `'\\''`)}'`)).toBeDefined();
  });

  it.each(ALLOWED)('lets it through: %s', (command) => {
    expect(blocked(command)).toBeUndefined();
  });
});

describe('hookOutput', () => {
  const input = (command: string) =>
    JSON.stringify({ cwd: CWD, tool_name: 'Bash', tool_input: { command } });

  it('denies a hosted command, naming production data', () => {
    const reason = hookOutput(input('npx supabase db push'), CWD, host)?.hookSpecificOutput
      .permissionDecisionReason;
    expect(reason).toMatch(/reaches production data.*`supabase db push`/);
  });

  it('denies a read of supabase/data/, naming the path', () => {
    const reason = hookOutput(input('cat supabase/data/x.sql'), CWD, host)?.hookSpecificOutput
      .permissionDecisionReason;
    expect(reason).toMatch(/reaches production data.*`supabase\/data\/x\.sql`/);
  });

  it('denies a supabase command it cannot read', () => {
    expect(hookOutput(input("npx supabase db query 'oops"), CWD, host)).toBeDefined();
  });
});
