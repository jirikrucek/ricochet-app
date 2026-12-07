import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { findRepoRoot } from './repoRoot';
import { reportLines, runChecks, verifyChecks } from './verifyChecks';

const root = findRepoRoot(import.meta.dirname);

describe('runChecks', () => {
  it('runs every check after one fails and reports each failure', () => {
    const ran: string[] = [];
    const exitCodes: Record<string, number | string> = {
      a: 0,
      b: 1,
      c: 0,
      d: 'did not start',
    };
    const results = runChecks(['a', 'b', 'c', 'd'], (name) => {
      ran.push(name);
      return exitCodes[name];
    });

    expect(ran).toEqual(['a', 'b', 'c', 'd']);
    expect(reportLines(results)).toEqual([
      'OK   a',
      'NOK  b (exit 1)',
      'OK   c',
      'NOK  d (did not start)',
    ]);
  });
});

// `npm run verify` and verification-checks.yml are two lists of the same
// commands (#386): CI keeps separate jobs, for parallel runs, readable
// failures and the Supabase setup the integration and E2E tests need, so
// this test is what keeps the lists the same.
describe('npm run verify and verification-checks.yml', () => {
  const { scripts } = JSON.parse(
    readFileSync(path.join(root, 'package.json'), 'utf8'),
  ) as { scripts: Record<string, string> };
  const workflow = parse(
    readFileSync(
      path.join(root, '.github/workflows/verification-checks.yml'),
      'utf8',
    ),
  ) as {
    jobs: Record<string, { steps: { name?: string; run?: string }[] }>;
  };

  // A verification command is a step whose whole `run` is `npm run <script>`.
  // Steps that set up (npm ci, the Playwright browser, local Supabase) run
  // longer scripts.
  const ciChecks = Object.values(workflow.jobs).flatMap((job) =>
    job.steps.flatMap(({ run }) => {
      const script = run?.trim().match(/^npm run ([\w:-]+)$/)?.[1];
      return script ? [script] : [];
    }),
  );

  it('runs the verify script', () => {
    expect(scripts.verify).toBe('node checks/verify.ts');
  });

  it('lists only npm scripts that exist', () => {
    expect(verifyChecks.filter((name) => !(name in scripts))).toEqual([]);
  });

  it('starts with build, which generates what typecheck needs', () => {
    expect(verifyChecks[0]).toBe('build');
  });

  it('lists no check twice', () => {
    expect(new Set(verifyChecks).size).toBe(verifyChecks.length);
  });

  it('runs in CI every check that verify runs, and only those', () => {
    expect([...ciChecks].sort()).toEqual([...verifyChecks].sort());
  });
});
