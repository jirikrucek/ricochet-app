import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { findRepoRoot } from './repoRoot';
import {
  describeViolation,
  findViolations,
  GUIDE_SECTION,
  thirdPartyCommand,
  writePermissions,
} from './workflowSplit';

const workflow = (job: string, top = 'permissions: {}') =>
  `name: Test\non: push\n${top}\njobs:\n  work:\n    runs-on: ubuntu-latest\n${job}`;

const writeJob = (...steps: string[]) =>
  [
    '    permissions:',
    '      contents: write',
    '    steps:',
    ...steps.map((step) => `      - ${step}`),
  ].join('\n');

describe('findViolations', () => {
  it('fails a job with contents: write that runs npm ci', () => {
    const violations = findViolations(
      '.github/workflows/test.yml',
      workflow(
        writeJob('name: Install\n        run: npm ci', 'run: gh pr create'),
      ),
    );

    expect(violations).toEqual([
      {
        file: '.github/workflows/test.yml',
        job: 'work',
        step: 'step 1 "Install"',
        reason: 'runs `npm ci`',
        writes: ['contents: write'],
      },
    ]);
  });

  it('passes a write job that runs only gh and jq', () => {
    const source = workflow(
      writeJob(
        'run: |\n          gh api repos/o/r/issues --jq .number | jq -r .\n          git push origin HEAD',
        'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7',
      ),
    );

    expect(findViolations('w.yml', source)).toEqual([]);
  });

  it('passes the repository scripts and the actions a write job may use', () => {
    const source = workflow(
      writeJob(
        'uses: actions/download-artifact@abc # v8',
        'run: bash .github/scripts/open-update-pr.sh',
        'run: node .github/scripts/check-overrides.mjs',
        'run: echo "npm ci" >> "$GITHUB_STEP_SUMMARY" # npx later',
        'run: |\n          # npm ci\n          curl --fail https://example.com',
      ),
    );

    expect(findViolations('w.yml', source)).toEqual([]);
  });

  it('passes a read-only job that runs npm, npx and an action', () => {
    const source = workflow(
      [
        '    permissions:',
        '      contents: read',
        '    steps:',
        '      - uses: actions/setup-node@abc # v7',
        '      - run: npm ci && npx --no-install ncu',
      ].join('\n'),
    );

    expect(findViolations('w.yml', source)).toEqual([]);
  });

  it('fails a job whose write permission comes from the workflow', () => {
    const source = workflow(
      '    steps:\n      - run: npx --no-install openspec update',
      'permissions:\n  pull-requests: write',
    );

    expect(findViolations('w.yml', source)).toMatchObject([
      { reason: 'runs `npx --no-install openspec update`' },
    ]);
  });

  it('lets a job narrow the workflow permissions', () => {
    const source = workflow(
      '    permissions:\n      contents: read\n    steps:\n      - run: npm ci',
      'permissions:\n  contents: write',
    );

    expect(findViolations('w.yml', source)).toEqual([]);
  });

  it.each([
    ['write-all', 'permissions: write-all'],
    ['a job without permissions under a workflow without them', ''],
  ])('fails %s that runs npm', (_, top) => {
    const source = workflow('    steps:\n      - run: npm ci', top);

    expect(findViolations('w.yml', source)).toHaveLength(1);
  });

  it('fails any other action in a write job', () => {
    const source = workflow(
      writeJob('uses: actions/setup-node@abc # v7', 'uses: ./.github/action'),
    );

    expect(findViolations('w.yml', source).map((v) => v.reason)).toEqual([
      'uses `actions/setup-node@abc`',
      'uses `./.github/action`',
    ]);
  });

  it('fails a write job that calls a reusable workflow', () => {
    const source = workflow(
      '    permissions:\n      issues: write\n    uses: ./.github/workflows/x.yml',
    );

    expect(findViolations('w.yml', source)).toMatchObject([
      { step: 'the job', writes: ['issues: write'] },
    ]);
  });

  it('reads a job built with a YAML merge key', () => {
    const source = [
      'on: push',
      'permissions: {}',
      'x-write: &write',
      '  permissions:',
      '    contents: write',
      '  steps:',
      '    - run: npm ci',
      'jobs:',
      '  work:',
      '    runs-on: ubuntu-latest',
      '    <<: *write',
    ].join('\n');

    expect(findViolations('w.yml', source)).toMatchObject([
      { job: 'work', reason: 'runs `npm ci`' },
    ]);
  });

  it('throws on a job without a body, naming the job', () => {
    expect(() =>
      findViolations('w.yml', 'on: push\njobs:\n  empty:\n'),
    ).toThrow('w.yml, job "empty" has no body');
  });

  it('throws on a file without jobs', () => {
    expect(() => findViolations('w.yml', 'name: Nothing')).toThrow(
      'w.yml has no jobs',
    );
  });
});

describe('thirdPartyCommand', () => {
  it.each([
    'npm ci',
    'echo start && npm run build',
    'if true; then\n  npx tsx run.ts\nfi',
    'FOO=1 npm ci',
    'sudo npm i -g x',
    'x=$(npm pkg get name)',
    './node_modules/.bin/eslint .',
    'node_modules/.bin/vitest',
    'pip install x',
    'corepack enable npm',
    "bash -c 'npm ci'",
    'sh -c "npx x"',
    '"npm" ci',
    '/usr/bin/npm ci',
    '! npm ci',
    'FOO="a b" npm ci',
    'node node_modules/.bin/x',
    'node --run build',
    'timeout 600 npm ci',
    'timeout -k 5 300 npx x',
    'nice -n 5 npm ci',
    "bash -lc 'npm ci'",
    'sh -exc "npx x"',
  ])('finds the command in %j', (script) => {
    expect(thirdPartyCommand(script)).toBeDefined();
  });

  it.each([
    'gh api repos/o/r',
    'echo "npm ci" > notes.txt',
    'echo npm',
    'node .github/scripts/extract-review.mjs "$RUNNER_TEMP/events.jsonl"',
    'git push origin npm-fix',
    'jq -r .name package.json',
    '# npm ci',
    'cp package.json "$RUNNER_TEMP/npm-copy"',
    'echo "$RUNNER_TEMP/opencode/node_modules/.bin" >> "$GITHUB_PATH"',
  ])('finds none in %j', (script) => {
    expect(thirdPartyCommand(script)).toBeUndefined();
  });
});

describe('writePermissions', () => {
  it('lists the scopes that can write', () => {
    expect(
      writePermissions(undefined, {
        contents: 'read',
        'pull-requests': 'write',
        issues: 'write',
      }),
    ).toEqual(['pull-requests: write', 'issues: write']);
  });

  it('reads none and read-all as read-only', () => {
    expect(writePermissions('read-all', undefined)).toEqual([]);
    expect(writePermissions({}, undefined)).toEqual([]);
    expect(writePermissions(null, undefined)).toEqual([]);
  });
});

describe('describeViolation', () => {
  it('names the workflow, job and step, and points to the guide', () => {
    const [violation] = findViolations(
      '.github/workflows/test.yml',
      workflow(writeJob('name: Install\n        run: npm ci')),
    );

    const message = describeViolation(violation);

    expect(message).toContain('.github/workflows/test.yml');
    expect(message).toContain('job "work"');
    expect(message).toContain('step 1');
    expect(message).toContain('npm ci');
    expect(message).toContain(GUIDE_SECTION);
  });
});

describe('the repository workflows', () => {
  const folder = path.join(
    findRepoRoot(import.meta.dirname),
    '.github/workflows',
  );

  it.each(readdirSync(folder).filter((name) => /\.ya?ml$/.test(name)))(
    '%s runs no third-party code in a job with a write permission',
    (name) => {
      const violations = findViolations(
        name,
        readFileSync(path.join(folder, name), 'utf8'),
      );

      expect(violations.map(describeViolation)).toEqual([]);
    },
  );
});
