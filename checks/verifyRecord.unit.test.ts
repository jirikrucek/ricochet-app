import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  startVerifyRecord,
  VERIFY_RECORD_FILE,
  verifyRecordProblem,
} from './verifyRecord';

let root: string;

const git = (...args: string[]) =>
  execFileSync(
    'git',
    ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args],
    { cwd: root, encoding: 'utf8' },
  ).trim();

const edit = (text: string) =>
  writeFileSync(path.join(root, 'tracked.txt'), text);

const commit = (text: string) => {
  edit(text);
  git('add', 'tracked.txt');
  git('commit', '-q', '--no-gpg-sign', '-m', text);
  return git('rev-parse', 'HEAD');
};

const verify = (passed: boolean) => startVerifyRecord(root)(passed);

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'verify-record-test-'));
  git('init', '-q');
  writeFileSync(path.join(root, '.gitignore'), `${VERIFY_RECORD_FILE}\n`);
  git('add', '.gitignore');
  commit('first');
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('verifyRecordProblem', () => {
  it('finds none after a pass on the current commit', () => {
    verify(true);

    expect(verifyRecordProblem(root)).toBeUndefined();
  });

  it('ignores untracked files', () => {
    writeFileSync(path.join(root, 'untracked.txt'), 'x');
    verify(true);

    expect(verifyRecordProblem(root)).toBeUndefined();
  });

  it('names a missing record', () => {
    expect(verifyRecordProblem(root)).toContain('no record');
  });

  it('reads a record a killed run left half-written as no record', () => {
    writeFileSync(path.join(root, VERIFY_RECORD_FILE), '{"commit":');

    expect(verifyRecordProblem(root)).toContain('no record');
  });

  it('names a failed run', () => {
    verify(false);

    expect(verifyRecordProblem(root)).toContain('failed');
  });

  it('names a record of another commit', () => {
    const verified = git('rev-parse', 'HEAD');
    verify(true);
    const head = commit('second');

    expect(verifyRecordProblem(root)).toContain(
      `ran on commit ${verified}, and HEAD is ${head}`,
    );
  });

  it('names a run with uncommitted changes, even once they are gone', () => {
    edit('changed');
    verify(true);
    edit('first');

    expect(verifyRecordProblem(root)).toContain('ran with uncommitted changes');
  });

  it.each([
    ['unstaged', () => edit('changed')],
    [
      'staged',
      () => {
        edit('changed');
        git('add', 'tracked.txt');
      },
    ],
  ])('names %s changes made after the run', (_, change) => {
    verify(true);
    change();

    expect(verifyRecordProblem(root)).toBe(
      'tracked files have uncommitted changes',
    );
  });
});

describe('startVerifyRecord', () => {
  it('leaves no record of a pass when the run is interrupted', () => {
    verify(true);

    // A run that never ends never calls what writes its record.
    startVerifyRecord(root);

    expect(verifyRecordProblem(root)).toContain('no record');
  });
});
