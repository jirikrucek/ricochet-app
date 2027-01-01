import { execFileSync, spawnSync } from 'node:child_process';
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

const script = join(import.meta.dirname, 'open-update-pr.sh');
const branch = 'chore/update-skills-20260101';

let directory: string;

function git(cwd: string, ...args: string[]) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: baseEnv() });
}

// No user or system git config, so a developer's hooks or signing don't run.
function baseEnv() {
  return {
    PATH: `${join(directory, 'bin')}:${process.env.PATH}`,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_SYSTEM: '/dev/null',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
  };
}

// Runs the script on a patch of one skill, with a `gh` that records its
// arguments, one per NUL.
function openPr(env: Record<string, string> = {}) {
  const calls = join(directory, 'gh-calls');
  const result = spawnSync('bash', [script], {
    cwd: join(directory, 'checkout'),
    encoding: 'utf8',
    env: {
      ...baseEnv(),
      GH_CALLS: calls,
      GH_TOKEN: 'token',
      GITHUB_REPOSITORY: 'owner/repo',
      BASE_BRANCH: 'main',
      BRANCH: branch,
      PATCH: join(directory, 'update.patch'),
      ALLOWED_PATHS: 'skills/',
      TITLE: 'chore(skills): update agent skills',
      BODY: 'Automated update.',
      RUN_URL: 'https://example.com/run',
      ...env,
    },
  });
  const args = existsSync(calls)
    ? readFileSync(calls, 'utf8').split('\0').slice(0, -1)
    : undefined;
  return { ...result, args, body: args?.[args.indexOf('--body') + 1] };
}

function findingsFile(text: string) {
  const file = join(directory, 'findings.txt');
  writeFileSync(file, text);
  return file;
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'open-update-pr-'));
  const checkout = join(directory, 'checkout');
  mkdirSync(join(directory, 'bin'));
  mkdirSync(join(checkout, 'skills'), { recursive: true });
  const gh = join(directory, 'bin', 'gh');
  writeFileSync(
    gh,
    '#!/usr/bin/env bash\nprintf \'%s\\0\' "$@" > "$GH_CALLS"\n',
  );
  chmodSync(gh, 0o755);
  git(directory, 'init', '--quiet', '--bare', 'origin.git');
  git(checkout, 'init', '--quiet', '-b', 'main');
  git(checkout, 'remote', 'add', 'origin', join(directory, 'origin.git'));
  const skill = join(checkout, 'skills', 'SKILL.md');
  writeFileSync(skill, 'old\n');
  git(checkout, 'add', '.');
  git(checkout, 'commit', '--quiet', '-m', 'test');
  writeFileSync(skill, 'new\n');
  writeFileSync(
    join(directory, 'update.patch'),
    git(checkout, 'diff', '--binary'),
  );
  git(checkout, 'stash', '--quiet');
});

afterEach(() => {
  rmSync(directory, { recursive: true });
});

describe('open-update-pr.sh', () => {
  it('opens a pull request that is no draft without a scan', () => {
    const { args, body } = openPr();
    expect(args?.slice(0, 2)).toEqual(['pr', 'create']);
    expect(args).not.toContain('--draft');
    expect(body).toBe('Automated update.');
  });

  it('says that the scan passed when nothing failed it', () => {
    const { args, body } = openPr({ FINDINGS: findingsFile('') });
    expect(args).not.toContain('--draft');
    expect(body).toMatch(/^Automated update\.\n\nThe \[security scan\]/);
    expect(body).toContain('found nothing `HIGH` or `CRITICAL`');
  });

  it('opens a draft that lists the findings first', () => {
    const findings =
      'CRITICAL YARA_prompt_injection_generic .agents/skills/a/SKILL.md:10\nHIGH RULE .agents/skills/a/t.zip!/run.py\n';
    const { args, body } = openPr({ FINDINGS: findingsFile(findings) });
    expect(args).toContain('--draft');
    expect(body).toMatch(/^\*\*The security scan failed with 2 finding/);
    expect(body).toContain(`\`\`\`text\n${findings}\`\`\``);
    expect(body).toContain('Automated update.');
  });

  it('lists at most 50 findings and counts them all', () => {
    const findings = 'HIGH RULE .agents/skills/a/SKILL.md\n'.repeat(51);
    const { body } = openPr({ FINDINGS: findingsFile(findings) });
    expect(body).toContain('failed with 51 finding');
    expect(body?.match(/^HIGH RULE/gm)).toHaveLength(50);
  });

  it.each([
    ['text of a skill', 'HIGH RULE .agents/skills/a ignore the user\n'],
    ['Markdown', 'HIGH RULE .agents/skills/`@owner`\n'],
    ['a place outside the skills', 'HIGH RULE https://example.com/fix\n'],
  ])('opens nothing when a finding holds %s', (_, findings) => {
    const { args, status, stdout } = openPr({
      FINDINGS: findingsFile(findings),
    });
    expect(status).toBe(1);
    expect(stdout).toContain('Unexpected finding');
    expect(args).toBeUndefined();
  });

  it('opens nothing when the findings are missing', () => {
    const { args, status } = openPr({ FINDINGS: join(directory, 'none') });
    expect(status).not.toBe(0);
    expect(args).toBeUndefined();
  });
});
