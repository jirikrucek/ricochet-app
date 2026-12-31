import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = join(import.meta.dirname, 'extract-review.mjs');
const fence = '```';
const review = { summary: 'Looks fine', comments: [{ path: 'a.ts', line: 1 }] };
const reviewJson = JSON.stringify(review, null, 2);

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'extract-review-'));
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

// Runs the script on one model reply and returns its exit code and output file.
function extract(reply: string) {
  const events = join(directory, 'events.jsonl');
  const output = join(directory, 'review.json');
  writeFileSync(
    events,
    JSON.stringify({ type: 'text', part: { messageID: 'm', text: reply } }),
  );
  const { status, stdout } = spawnSync('node', [script, events, output], {
    encoding: 'utf8',
  });
  return {
    status,
    stdout,
    review: status === 0 ? JSON.parse(readFileSync(output, 'utf8')) : undefined,
  };
}

describe('extract-review', () => {
  it('extracts a bare JSON object', () => {
    expect(extract(JSON.stringify(review)).review).toEqual(review);
  });

  it('extracts the fenced review after prose that holds a brace', () => {
    const reply = `I checked \`\${{ vars.X || y }}\` and found:\n\n${fence}json\n${reviewJson}\n${fence}\n`;
    const result = extract(reply);
    expect(result.status).toBe(0);
    expect(result.review).toEqual(review);
  });

  it('extracts a fenced review whose comment quotes a fence', () => {
    const quoting = {
      summary: 'ok',
      comments: [{ body: `see\n${fence}js\nx\n${fence}\nend` }],
    };
    const reply = `${fence}json\n${JSON.stringify(quoting).replaceAll('\\n', '\n')}\n${fence}`;
    expect(extract(reply).review).toEqual(quoting);
  });

  it('extracts the review whose comment quotes a review-shaped fenced block', () => {
    const example = JSON.stringify({ summary: 'x', comments: [] });
    const real = {
      summary: 'real',
      comments: [{ body: `example:\n${fence}json\n${example}\n${fence}\nend` }],
    };
    const reply = `${fence}json\n${JSON.stringify(real).replaceAll('\\n', '\n')}\n${fence}`;
    expect(extract(reply).review).toEqual(real);
  });

  it('extracts an unfenced review that follows prose holding a brace', () => {
    const reply = `The \`{...}\` slice fails.\n\n${JSON.stringify(review)}\n`;
    expect(extract(reply).review).toEqual(review);
  });

  it('extracts the fenced review whose comment quotes a fence after prose holding a brace', () => {
    const quoting = {
      summary: 'ok',
      comments: [{ body: `see\n${fence}js\nx\n${fence}\nend` }],
    };
    const json = JSON.stringify(quoting).replaceAll('\\n', '\n');
    const reply = `Quoting \`{{ x }}\`:\n${fence}json\n  ${json}\n${fence}\n`;
    expect(extract(reply).review).toEqual(quoting);
  });

  it('extracts a review that quotes a review as an escaped string, after prose holding a brace', () => {
    const example = JSON.stringify({ summary: 'x', comments: [] });
    const real = {
      summary: 'real',
      comments: [{ body: `example:\n${fence}json\n${example}\n${fence}\nend` }],
    };
    const json = JSON.stringify(real).replaceAll('\\n', '\n');
    const reply = `Quoting \`{{ x }}\`:\n${fence}json\n  ${json}\n${fence}\n`;
    expect(extract(reply).review).toEqual(real);
  });

  it('fails when an example review follows the review', () => {
    const example = JSON.stringify({ summary: 'x', comments: [] });
    const reply = `Quoting \`{{ x }}\`:\n${fence}json\n${reviewJson}\n${fence}\nThe format:\n${fence}json\n${example}\n${fence}\n`;
    const { status, stdout } = extract(reply);
    expect(status).toBe(1);
    expect(stdout).toContain('different reviews');
  });

  it('fails when an unfenced example review follows the review', () => {
    const example = JSON.stringify({ summary: 'x', comments: [] });
    const reply = `${reviewJson}\n\nThe format:\n${example}\n`;
    const { status, stdout } = extract(reply);
    expect(status).toBe(1);
    expect(stdout).toContain('different reviews');
  });

  it('skips a fenced block that is not the review', () => {
    const reply = `${fence}json\n${reviewJson}\n${fence}\nThe diff had:\n${fence}json\n{"a": 1}\n${fence}\n`;
    expect(extract(reply).review).toEqual(review);
  });

  it('ignores a code block after the review', () => {
    const reply = `${fence}json\n${reviewJson}\n${fence}\n${fence}bash\nnpm test\n${fence}\n`;
    expect(extract(reply).review).toEqual(review);
  });

  it('fails when the reply holds no JSON object', () => {
    const { status, stdout } = extract('Looks good to me');
    expect(status).toBe(1);
    expect(stdout).toContain('::error::The reply holds no JSON object');
  });

  it('fails when a string holds an unescaped double quote', () => {
    const { status, stdout } = extract(
      '{"summary": "Fixes the "retry" button", "comments": []}',
    );
    expect(status).toBe(1);
    expect(stdout).toContain('::error::The reply holds no review:');
    expect(stdout).toContain('is not valid JSON');
  });

  it('names the problem of each candidate when none is a review', () => {
    const reply = `${fence}json\n{"summary": "x", "comments": [\n${fence}\n${fence}json\n{"a": 1}\n${fence}\n`;
    const { status, stdout } = extract(reply);
    expect(status).toBe(1);
    expect(stdout).toContain('::error::The reply holds no review:');
    expect(stdout).toContain('fenced json block 2 is not a review');
    expect(stdout).toContain('fenced json block 1 is not valid JSON');
  });
});
