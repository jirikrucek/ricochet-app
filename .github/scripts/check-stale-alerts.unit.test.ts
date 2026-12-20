import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = join(import.meta.dirname, 'check-stale-alerts.mjs');
const DAY_MS = 24 * 60 * 60 * 1000;

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'check-stale-alerts-'));
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

// A fictional open alert, as the Dependabot alerts API returns it, opened
// `ageDays` days ago.
function alert(number: number, ageDays: number, name = 'left-pad') {
  return {
    number,
    state: 'open',
    created_at: new Date(Date.now() - ageDays * DAY_MS).toISOString(),
    html_url: `https://github.com/example/repo/security/dependabot/${number}`,
    dependency: { package: { ecosystem: 'npm', name } },
    security_advisory: { severity: 'high' },
  };
}

// Writes the alerts one per line, as `gh api --jq '.[]'` does, runs the
// script on them, and returns its exit code and output.
function check(alerts: object[], ...flags: string[]) {
  const file = join(directory, 'alerts.jsonl');
  writeFileSync(file, alerts.map((a) => JSON.stringify(a)).join('\n'));
  return spawnSync(process.execPath, [script, ...flags, file], {
    encoding: 'utf8',
  });
}

describe('check-stale-alerts', () => {
  it('passes when no alert is open', () => {
    const run = check([], '--days', '3');
    expect(run.status).toBe(0);
    expect(run.stdout).toContain(
      'No open Dependabot alert is older than 3 days (0 open).',
    );
  });

  it('passes when every open alert is 3 days old or younger', () => {
    const run = check([alert(1, 1), alert(2, 2.9)], '--days', '3');
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('(2 open)');
    expect(run.stdout).not.toContain('::error');
  });

  it('fails and names each alert older than 3 days, and only those', () => {
    const run = check(
      [alert(7, 4, 'tar'), alert(8, 1), alert(9, 10, 'cross-spawn')],
      '--days',
      '3',
    );
    expect(run.status).toBe(1);
    const errors = run.stdout
      .split('\n')
      .filter((line) => line.startsWith('::error'));
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain(
      '::error title=Dependabot alert open over 3 days::#7 tar (high)',
    );
    expect(errors[0]).toContain(
      'https://github.com/example/repo/security/dependabot/7',
    );
    expect(errors[1]).toContain('#9 cross-spawn (high)');
    expect(run.stdout).toContain(
      '2 open Dependabot alert(s) older than 3 days.',
    );
  });

  it('escapes alert text that would split a workflow command', () => {
    const run = check([alert(5, 4, 'evil\n::warning::x%')], '--days', '3');
    expect(run.status).toBe(1);
    expect(run.stdout).toContain('#5 evil%0A::warning::x%25 (high)');
    expect(run.stdout).not.toMatch(/^::warning::/m);
  });

  it('rejects a missing or invalid --days', () => {
    expect(check([]).status).not.toBe(0);
    expect(check([], '--days', '0').status).not.toBe(0);
    expect(check([], '--days', 'three').status).not.toBe(0);
  });
});
