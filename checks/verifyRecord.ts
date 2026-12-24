// The record of the last `npm run verify` of a checkout, which checks/verify.ts
// writes and `npm run checklist:tick` reads before it ticks step 5
// (docs/guides/issue-tracker-guide.md#commands).
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// Gitignored, so each checkout and worktree has its own.
export const VERIFY_RECORD_FILE = '.verify-record.json';

type CheckoutState = { commit: string; uncommitted: boolean };
type VerifyRecord = CheckoutState & { passed: boolean };

// Untracked files don't count as uncommitted changes.
function readCheckoutState(root: string): CheckoutState {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  return {
    commit: git('rev-parse', 'HEAD'),
    uncommitted: git('status', '--porcelain', '--untracked-files=no') !== '',
  };
}

/**
 * Removes the previous record, so an interrupted run leaves none, and returns
 * what writes this run's. The commit and the uncommitted changes are those at
 * the start of the run.
 */
export function startVerifyRecord(root: string): (passed: boolean) => void {
  const file = path.join(root, VERIFY_RECORD_FILE);
  rmSync(file, { force: true });
  const state = readCheckoutState(root);
  return (passed) => {
    const record: VerifyRecord = { ...state, passed };
    writeFileSync(file, `${JSON.stringify(record)}\n`);
  };
}

// A record a killed run left half-written reads like a missing one.
function readVerifyRecord(file: string): VerifyRecord | undefined {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as VerifyRecord;
  } catch {
    return undefined;
  }
}

/**
 * Why the checkout has no verify pass of its current commit, or nothing when
 * it has one.
 */
export function verifyRecordProblem(root: string): string | undefined {
  const record = readVerifyRecord(path.join(root, VERIFY_RECORD_FILE));
  if (!record) {
    return 'this checkout has no record of a finished `npm run verify`';
  }
  if (record.passed !== true) return 'the last `npm run verify` failed';
  const { commit, uncommitted } = readCheckoutState(root);
  if (record.commit !== commit) {
    return `the last \`npm run verify\` ran on commit ${record.commit}, and HEAD is ${commit}`;
  }
  if (record.uncommitted !== false) {
    return 'the last `npm run verify` ran with uncommitted changes to tracked files';
  }
  if (uncommitted) return 'tracked files have uncommitted changes';
  return undefined;
}
