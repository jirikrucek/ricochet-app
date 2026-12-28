import { describe, expect, it } from 'vitest';

import { blockedAction, type Host, hookOutput } from './mergeAndDiscard.ts';
import { hostedSupabaseAction, supabaseArgs } from './hostedProject.ts';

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
  // The backup script, which reaches one on macOS (issue #705).
  'npm run supabase:backup -- preview',
  'npm run supabase:backup -- production',
  'npm run supabase:backup production',
  'npm run -s supabase:backup -- production',
  'npm --prefix . run-script supabase:backup -- preview',
  'npm run supabase:backup -- "$ENVIRONMENT"',
  'npm run supabase:backup -- local production',
  'pnpm supabase:backup preview',
  'yarn run supabase:backup preview',
  'node --run supabase:backup -- production',
  'node --run=supabase:backup -- production',
  'node tools/supabase/takeBackup.ts production',
  'cd tools/supabase && node --no-warnings ./takeBackup.ts preview',
  "printf 'Ricochet\\n' | npm run supabase:backup -- production 2>&1 | tail -5",
  // The restore script, which reaches one there too (issue #706).
  'npm run supabase:restore -- preview supabase/data/preview/backups/x',
  'npm run supabase:restore production /Volumes/backups/x',
  'npm run supabase:restore -- production /Volumes/backups/x abcdefghijklmnopqrst',
  'npm run supabase:restore -- "$ENVIRONMENT" backup',
  'npm run supabase:restore',
  'pnpm supabase:restore preview backup',
  'node --run supabase:restore -- preview backup',
  'node tools/supabase/restoreBackup.ts preview backup',
  'node /work/706-supabase-restore/tools/supabase/takeBackup.ts local production',
  'echo preview | npm run supabase:restore -- preview backup 2>&1 | tail -5',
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
  'cat supabase/data/players.sql',
  'cat <<EOF > supabase/data/players.sql\nselect 1;\nEOF',
  'echo hi 2>&1 >&2',
  'npm run supabase:backup -- local',
  'echo local | npm run supabase:backup -- local 2>&1 | tail -5',
  'node tools/supabase/takeBackup.ts local',
  'npm run supabase:restore -- local supabase/data/local/backups/x',
  'echo local | node tools/supabase/restoreBackup.ts local /tmp/x',
  'npx prettier --check tools/supabase/takeBackup.ts',
  'grep -n supabase:backup package.json',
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

describe('blockedAction', () => {
  it.each(HOSTED)('denies a command on a hosted project: %s', (command) => {
    expect(blocked(command)).toBeDefined();
  });

  it.each(HOSTED)('denies it inside bash -c: %s', (command) => {
    expect(blocked(`bash -lc '${command.replaceAll("'", `'\\''`)}'`)).toBeDefined();
  });

  it.each(ALLOWED)('lets it through: %s', (command) => {
    expect(blocked(command)).toBeUndefined();
  });
});

describe('hookOutput', () => {
  const input = (command: string) =>
    JSON.stringify({ cwd: CWD, tool_name: 'Bash', tool_input: { command } });

  it('denies a hosted command, naming it', () => {
    const reason = hookOutput(input('npx supabase db push'), CWD, host)?.hookSpecificOutput
      .permissionDecisionReason;
    expect(reason).toMatch(/reaches a hosted Supabase project.*`supabase db push`/);
  });

  it('denies a supabase command it cannot read', () => {
    expect(hookOutput(input("npx supabase db query 'oops"), CWD, host)).toBeDefined();
  });
});
