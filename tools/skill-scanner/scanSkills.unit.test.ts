import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'scan-skills-'));
  mkdirSync(join(directory, 'bin'));
  mkdirSync(join(directory, 'skills', 'changelog'), { recursive: true });
});

afterEach(() => {
  rmSync(directory, { recursive: true });
});

// Runs the command with a `docker` whose build exits `build`, and whose scan
// exits `exit` and reports one finding per severity.
function scan({ build = 0, exit = 0, severities = [] as string[] }) {
  const report = join(directory, 'report.json');
  writeFileSync(
    report,
    JSON.stringify({
      summary: {},
      results: [
        {
          skill_path: '/skills/changelog',
          findings: severities.map((severity) => ({
            severity,
            rule_id: 'RULE',
            title: 'Title',
            file_path: 'SKILL.md',
            line_number: 3,
            snippet: 'text of the skill',
          })),
        },
      ],
    }),
  );
  const docker = join(directory, 'bin', 'docker');
  writeFileSync(
    docker,
    `#!/usr/bin/env bash
if [ "$1" = build ]; then exit ${build}; fi
cat "${report}"
exit ${exit}
`,
  );
  chmodSync(docker, 0o755);
  const findings = join(directory, 'findings.txt');
  const skills = join(directory, 'skills');
  const { status, stdout } = spawnSync(
    process.execPath,
    [
      join(import.meta.dirname, 'scanSkills.ts'),
      '--findings',
      findings,
      skills,
    ],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${join(directory, 'bin')}:${process.env.PATH}`,
      },
    },
  );
  return {
    status,
    stdout,
    skills,
    findings: existsSync(findings) ? readFileSync(findings, 'utf8') : undefined,
  };
}

describe('skills:scan', () => {
  it('passes with an empty findings file when nothing is HIGH', () => {
    const { status, stdout, findings } = scan({ severities: ['MEDIUM'] });
    expect(status).toBe(0);
    expect(findings).toBe('');
    expect(stdout).toContain('pass: 1 skills scanned, 1 findings');
  });

  it('exits 1 and writes only the findings that fail the scan', () => {
    const { status, skills, findings } = scan({
      exit: 1,
      severities: ['CRITICAL', 'MEDIUM', 'HIGH'],
    });
    expect(status).toBe(1);
    expect(findings).toBe(
      `CRITICAL RULE ${skills}/changelog/SKILL.md:3\nHIGH RULE ${skills}/changelog/SKILL.md:3\n`,
    );
  });

  it.each([
    ['the image does not build', { build: 1 }],
    ['the scanner crashes', { exit: 2 }],
    ['the scanner fails without a failing finding', { exit: 1 }],
    ['the scanner passes a failing finding', { severities: ['HIGH'] }],
  ])('exits 2 and writes no findings file when %s', (_, outcome) => {
    const { status, findings } = scan(outcome);
    expect(status).toBe(2);
    expect(findings).toBeUndefined();
  });
});
