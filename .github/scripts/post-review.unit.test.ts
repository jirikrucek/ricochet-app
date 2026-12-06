import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = join(import.meta.dirname, 'post-review.sh');
const headSha = 'a'.repeat(40);

// New-side lines of src/a.ts that this diff shows: 1 and 3 are context, 2 is
// added, then 11 and 12 are context around a deleted line. Line 13, line 40 and
// every line of another file, deleted src/gone.ts included, are outside it.
const diff = [
  'diff --git a/src/a.ts b/src/a.ts',
  'index 1111111..2222222 100644',
  '--- a/src/a.ts',
  '+++ b/src/a.ts',
  '@@ -1,2 +1,3 @@',
  ' one',
  '+two',
  ' three',
  '@@ -10,3 +11,2 @@',
  ' ten',
  '-eleven',
  ' twelve',
  'diff --git a/src/gone.ts b/src/gone.ts',
  'deleted file mode 100644',
  '--- a/src/gone.ts',
  '+++ /dev/null',
  '@@ -1,2 +0,0 @@',
  '-x',
  '-y',
  '',
].join('\n');

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'post-review-'));
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

type Env = Partial<Record<'PR_NUMBER' | 'HEAD_SHA', string>>;

// Runs the script in DRY_RUN mode on one reply and diff, so it prints the
// review it would post and never calls GitHub.
function post(reply: string, env: Env = {}) {
  const reviewFile = join(directory, 'review.json');
  const diffFile = join(directory, 'pr.diff');
  writeFileSync(reviewFile, reply);
  writeFileSync(diffFile, diff);
  const { status, stdout } = spawnSync('bash', [script], {
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH,
      DRY_RUN: 'true',
      PR_NUMBER: '42',
      HEAD_SHA: headSha,
      REVIEW_FILE: reviewFile,
      DIFF_FILE: diffFile,
      MODEL: 'opencode-go/glm-5.3#high',
      RUN_URL: 'https://example.com/run/1',
      ...env,
    },
  });
  // stdout is a "Review: N inline comment(s)" line, then the review as JSON.
  const [summaryLine, ...json] = stdout.split('\n');
  return {
    status,
    stdout,
    summaryLine,
    review:
      status === 0
        ? (JSON.parse(json.join('\n')) as {
            commit_id: string;
            event: string;
            body: string;
            comments: {
              path: string;
              line: number;
              side: string;
              body: string;
            }[];
          })
        : undefined,
  };
}

const finding = (path: string, line: number, body: string) => ({
  path,
  line,
  severity: 'major',
  body,
});

describe('post-review', () => {
  describe('a reply that is not a review object', () => {
    it.each([
      ['not JSON', 'I could not review this.'],
      ['a JSON array', '[]'],
      ['an object without a summary', '{"comments": []}'],
      [
        'an object with a summary that is not a string',
        '{"summary": 1, "comments": []}',
      ],
      ['an object without comments', '{"summary": "Fine"}'],
      [
        'an object whose comments are not an array',
        '{"summary": "Fine", "comments": {}}',
      ],
    ])('fails with the error line: %s', (_name, reply) => {
      const result = post(reply);
      expect(result.status).toBe(1);
      expect(result.stdout).toBe(
        "::error::The model's reply is not a review object; see the review job's output\n",
      );
    });

    it('accepts a review object with no comments', () => {
      const result = post('{"summary": "Fine", "comments": []}');
      expect(result.status).toBe(0);
      expect(result.review?.body).toContain('Fine');
    });
  });

  describe('comments against the diff', () => {
    it('keeps comments on lines the diff shows and moves the rest to the summary', () => {
      const result = post(
        JSON.stringify({
          summary: 'Two things.',
          comments: [
            finding('src/a.ts', 1, 'on a context line'),
            finding('src/a.ts', 2, 'on an added line'),
            finding('src/a.ts', 12, 'after a deleted line'),
            finding('src/a.ts', 13, 'just after the second hunk'),
            finding('src/gone.ts', 1, 'in a deleted file'),
            finding('src/a.ts', 40, 'on a line the diff does not show'),
            finding('src/other.ts', 2, 'in a file the diff does not touch'),
          ],
        }),
      );
      expect(result.status).toBe(0);
      expect(result.summaryLine).toBe('Review: 3 inline comment(s)');

      const review = result.review!;
      expect(review.commit_id).toBe(headSha);
      expect(review.event).toBe('COMMENT');
      expect(
        review.comments.map(({ path, line, side }) => ({ path, line, side })),
      ).toEqual([
        { path: 'src/a.ts', line: 1, side: 'RIGHT' },
        { path: 'src/a.ts', line: 2, side: 'RIGHT' },
        { path: 'src/a.ts', line: 12, side: 'RIGHT' },
      ]);
      expect(review.comments[1].body).toBe('🟠 **major**\n\non an added line');

      const [, outside] = review.body.split('### Findings outside the diff');
      expect(outside).toContain(
        '`src/a.ts`:40: on a line the diff does not show',
      );
      expect(outside).toContain('`src/a.ts`:13: just after the second hunk');
      expect(outside).toContain('`src/gone.ts`:1: in a deleted file');
      expect(outside).toContain(
        '`src/other.ts`:2: in a file the diff does not touch',
      );
      expect(outside).not.toContain('on an added line');
      expect(outside).not.toContain('after a deleted line');
      expect(review.body).toContain('7 finding(s), 3 inline');
    });

    it('lists no findings section when every comment is inline', () => {
      const result = post(
        JSON.stringify({
          summary: 'One thing.',
          comments: [finding('src/a.ts', 3, 'on a context line')],
        }),
      );
      expect(result.review?.comments).toHaveLength(1);
      expect(result.review?.body).not.toContain('Findings outside the diff');
    });
  });

  describe('the pull request number and commit SHA', () => {
    const reply = '{"summary": "Fine", "comments": []}';
    const error = '::error::Unexpected pull request number or commit SHA\n';

    it.each([
      ['empty', ''],
      ['not a number', 'abc'],
      ['a number followed by a command', '42; echo hi'],
      ['negative', '-1'],
    ])('fails on a PR_NUMBER that is %s', (_name, PR_NUMBER) => {
      const result = post(reply, { PR_NUMBER });
      expect(result.status).toBe(1);
      expect(result.stdout).toBe(error);
    });

    it.each([
      ['empty', ''],
      ['a branch name', 'main'],
      ['too short', 'a'.repeat(39)],
      ['too long', 'a'.repeat(41)],
      ['upper case', 'A'.repeat(40)],
      ['not hexadecimal', 'g'.repeat(40)],
    ])('fails on a HEAD_SHA that is %s', (_name, HEAD_SHA) => {
      const result = post(reply, { HEAD_SHA });
      expect(result.status).toBe(1);
      expect(result.stdout).toBe(error);
    });
  });
});
