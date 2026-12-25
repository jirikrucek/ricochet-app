// The stored runs of the review lens eval (docs/guides/evals-guide.md): one
// file per run, written once and never changed. Grading reads these files, so
// a changed grader grades old runs again without running an agent.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import type { Config, Tokens } from './adapters.ts';

/** The gitignored folder of the stored runs, from the repository root. */
export const RUNS_DIR = 'evals/runs';

/** What tells one run from every other. */
export type RunKey = {
  caseId: string;
  config: Config;
  /** A digest of what the run tests: see `inputsDigest`. */
  inputs: string;
  /** From 1 up to the repeat count. */
  repeat: number;
};

export type StoredRun = RunKey & {
  /** What the harness prints as its version. */
  harnessVersion: string;
  models: string[];
  tokens: Tokens;
  /** The usage as the harness reports it. */
  usage: unknown;
  /** The lens's report, as the harness returned it. */
  report: string;
  startedAt: string;
  durationMs: number;
};

/**
 * A short digest of what a run tests besides its config: the agent setup, the
 * prompt and the case's diff. A run is stored under it, so an edit to a
 * skill, to the prompt or to a case's commits or planted defect starts new
 * runs instead of reusing the old ones, while an edit to a case's expected
 * finding or to the grader grades the stored runs again.
 */
export function inputsDigest(parts: readonly string[]): string {
  return createHash('sha256')
    .update(JSON.stringify(parts))
    .digest('hex')
    .slice(0, 12);
}

/** The file of one run, under the folder of the stored runs. */
export function runFile(
  runsDir: string,
  { caseId, config, inputs, repeat }: RunKey,
) {
  return path.join(
    runsDir,
    caseId,
    `${config.harness}-${config.model}-${config.effort}`,
    inputs,
    `${repeat}.json`,
  );
}

/** The stored run of a key, or undefined when none is stored. */
export function readRun(runsDir: string, key: RunKey): StoredRun | undefined {
  let text: string;
  try {
    text = readFileSync(runFile(runsDir, key), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw error;
  }
  return JSON.parse(text) as StoredRun;
}

/** Stores a run. Throws when its key already has one: a run never changes. */
export function storeRun(runsDir: string, run: StoredRun): void {
  const file = runFile(runsDir, run);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(run, null, 2)}\n`, { flag: 'wx' });
}
