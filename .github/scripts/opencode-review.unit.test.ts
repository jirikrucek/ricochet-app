import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const root = join(import.meta.dirname, '../..');
const workflow = parse(
  readFileSync(join(root, '.github/workflows/opencode-review.yml'), 'utf8'),
) as { jobs: { review: { steps: { name?: string; run?: string }[] } } };
const script = workflow.jobs.review.steps.find(
  (step) => step.name === 'Review',
)!.run!;

const review = { summary: 'Looks fine', comments: [] };
const valid = JSON.stringify(review);
const unescapedQuote =
  '{"summary": "Fixes the "retry" button", "comments": []}';

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'opencode-review-'));

  // The actual workflow step runs with OpenCode replaced by a stand-in that
  // prints the next prepared reply, or fails when there is none. The shell,
  // jq and extract-review.mjs run their real code.
  writeFileSync(
    join(directory, 'opencode'),
    `#!/usr/bin/env bash
echo run >> "$RUNNER_TEMP/calls"
cat "$RUNNER_TEMP/reply-$(wc -l < "$RUNNER_TEMP/calls" | tr -d ' ').jsonl"
`,
    { mode: 0o755 },
  );
  writeFileSync(join(directory, 'calls'), '');
});

afterEach(() => rmSync(directory, { recursive: true, force: true }));

function runStep(...replies: string[]) {
  for (const [index, text] of replies.entries()) {
    const events = [
      { type: 'text', part: { messageID: 'm', text } },
      {
        type: 'step_finish',
        part: { tokens: { input: 10, output: 2, reasoning: 1 } },
      },
    ];
    writeFileSync(
      join(directory, `reply-${index + 1}.jsonl`),
      events.map((event) => JSON.stringify(event)).join('\n') + '\n',
    );
  }
  // As GitHub runs a step that names no shell.
  const { status, stdout } = spawnSync('bash', ['-e', '-c', script], {
    cwd: root,
    encoding: 'utf8',
    env: {
      PATH: `${directory}${delimiter}${process.env.PATH}`,
      RUNNER_TEMP: directory,
      GITHUB_STEP_SUMMARY: join(directory, 'summary.md'),
      OPENCODE_API_KEY: 'test-key',
      MODEL: 'test-model',
    },
  });
  const output = join(directory, 'review.json');
  return {
    status,
    runs: readFileSync(join(directory, 'calls'), 'utf8').split('\n').length - 1,
    review: existsSync(output)
      ? JSON.parse(readFileSync(output, 'utf8'))
      : undefined,
    annotations: stdout.match(/^::\w+::/gm) ?? [],
  };
}

describe('the Review step of opencode-review.yml', () => {
  it('runs the model once when the first reply holds a review', () => {
    expect(runStep(valid)).toEqual({
      status: 0,
      runs: 1,
      review,
      annotations: [],
    });
  });

  it('runs the model once more when the first reply holds no valid review', () => {
    expect(runStep(unescapedQuote, valid)).toEqual({
      status: 0,
      runs: 2,
      review,
      annotations: ['::warning::'],
    });
    expect(readFileSync(join(directory, 'summary.md'), 'utf8')).toContain(
      '20 input, 0 cache read, 6 output tokens',
    );
  });

  it('fails when the second reply holds no valid review either', () => {
    expect(runStep(unescapedQuote, unescapedQuote, valid)).toEqual({
      status: 1,
      runs: 2,
      review: undefined,
      annotations: ['::warning::', '::error::'],
    });
  });

  it('fails without a second run when OpenCode itself fails', () => {
    expect(runStep()).toMatchObject({ status: 1, runs: 1 });
  });
});
