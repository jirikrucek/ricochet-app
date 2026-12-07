import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { parse } from 'yaml';

const workflow = parse(
  readFileSync(
    new URL('../workflows/claude-code-implement.yml', import.meta.url),
    'utf8',
  ),
) as { jobs: { start: { steps: { run: string }[] } } };
const script = workflow.jobs.start.steps[0]!.run;
const time = '2026-12-07T10:00:00Z';
const addition = (id: number) => ({
  id,
  event: 'labeled',
  created_at: time,
  label: { name: 'ready-for-agent' },
  actor: { id: 501 },
});

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'claude-code-implement-'));

  // The actual workflow step runs with GitHub and the external start endpoint
  // replaced by local fixtures. jq and the shell run their real code.
  writeFileSync(
    join(directory, 'gh'),
    `#!/usr/bin/env bash
case "$*" in
  *'/events?'*) cat "$RUNNER_TEMP/events.json" ;;
  *'/issues/comments/'*) cat "$RUNNER_TEMP/comment.md" >&2 ;;
  *'/comments?'*) cat "$RUNNER_TEMP/comments.json" ;;
  *'/comments '*) echo 900 ;;
  *) exit 42 ;;
esac
`,
    { mode: 0o755 },
  );
  writeFileSync(
    join(directory, 'curl'),
    `#!/usr/bin/env bash
cat > /dev/null
printf 'fire\\n' >> "$RUNNER_TEMP/calls"
echo '{"claude_code_session_url":"https://claude.ai/code/cse_test"}'
`,
    { mode: 0o755 },
  );
  writeFileSync(join(directory, 'calls'), '');
});

afterEach(() => rmSync(directory, { recursive: true, force: true }));

function run(number: number, eventIds: number[], comments: object[]) {
  writeFileSync(
    join(directory, 'events.json'),
    JSON.stringify(eventIds.map((id) => [addition(id)])),
  );
  writeFileSync(join(directory, 'comments.json'), JSON.stringify([comments]));
  execFileSync('bash', ['-e', '-o', 'pipefail', '-c', script], {
    env: {
      PATH: [directory, process.env.PATH].join(delimiter),
      RUNNER_TEMP: directory,
      GITHUB_STEP_SUMMARY: join(directory, 'summary'),
      REPO: 'fixture/repository',
      ISSUE: '42',
      LABEL_ADDED_AT: time,
      LABEL_ACTOR_ID: '501',
      RUN_URL: `https://github.com/fixture/repository/actions/runs/${number}`,
      ROUTINE_ID: 'trig_test',
      ROUTINE_TOKEN: 'unit-test',
    },
    stdio: 'pipe',
  });
}

function readClaim() {
  return {
    user: { login: 'github-actions[bot]' },
    body: readFileSync(join(directory, 'comment.md'), 'utf8'),
  };
}

it('skips repeated delivery and fires for a different addition in the same second', () => {
  run(1, [101], []);
  const firstClaim = readClaim();
  expect(firstClaim.body).toContain('<!-- label-event: 101 -->');
  expect(readFileSync(join(directory, 'calls'), 'utf8')).toBe('fire\n');

  run(2, [101], [firstClaim]);
  expect(readFileSync(join(directory, 'calls'), 'utf8')).toBe('fire\n');

  run(3, [101, 102], [firstClaim]);
  const laterClaim = readClaim();
  expect(laterClaim.body).toContain('<!-- label-event: 102 -->');
  expect(readFileSync(join(directory, 'calls'), 'utf8')).toBe('fire\nfire\n');

  run(4, [101, 102], [firstClaim, laterClaim]);
  expect(readFileSync(join(directory, 'calls'), 'utf8')).toBe('fire\nfire\n');
});

it('skips a rerun of an already claimed workflow run', () => {
  run(1, [101], []);
  run(1, [101, 102], [readClaim()]);

  expect(readFileSync(join(directory, 'calls'), 'utf8')).toBe('fire\n');
});

it('coalesces indistinguishable deliveries when both same-second events are already visible', () => {
  run(1, [101, 102], []);
  const claim = readClaim();
  expect(claim.body).toContain('<!-- label-event: 102 -->');

  run(2, [101, 102], [claim]);
  expect(readFileSync(join(directory, 'calls'), 'utf8')).toBe('fire\n');
});
