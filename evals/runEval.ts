// `npm run eval -- --config <harness>:<model>:<effort> [--config ...]
// [--case <id> ...] [--repeat <n>]` runs the quality lens on the eval's cases
// and prints the pass rate per case and config, and
// `npm run eval -- --dry-run [--case <id> ...]` shows each case's checkout
// without starting an agent. docs/guides/evals-guide.md says who starts it:
// it is in neither `npm run verify` nor a workflow.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { findRepoRoot } from '../checks/repoRoot.ts';
import {
  ADAPTERS,
  type Config,
  deniedReads,
  configLabel,
  type Harness,
  parseConfig,
  runEnv,
} from './adapters.ts';
import { type Case, CASES_DIR, loadCases } from './cases.ts';
import {
  type Checkout,
  createCheckout,
  git,
  overlayDigest,
} from './checkout.ts';
import {
  gradeStored,
  type Plan,
  runMissing,
  type RunResult,
} from './evalPlan.ts';
import {
  BRIEF_SKILL,
  briefOf,
  buildPrompt,
  LENS,
  LENS_TABLE_SKILL,
  lensSkill,
} from './prompt.ts';
import { resultLines } from './report.ts';
import { inputsDigest, RUNS_DIR } from './runs.ts';

const USAGE = `Usage: npm run eval -- --config <harness>:<model>:<effort> [--config ...] [--case <id> ...] [--repeat <n>]
       npm run eval -- --dry-run [--case <id> ...]`;

// How long one agent may run. A lens run takes a few minutes; one that takes
// this long hangs, and would hold up every run after it.
const RUN_TIMEOUT_MS = 30 * 60 * 1000;

function usageError(problem: string): never {
  console.error(`${problem}\n${USAGE}`);
  process.exit(2);
}

function readArgs() {
  let values;
  try {
    ({ values } = parseArgs({
      options: {
        case: { type: 'string', multiple: true, default: [] },
        config: { type: 'string', multiple: true, default: [] },
        repeat: { type: 'string', default: '1' },
        'dry-run': { type: 'boolean', default: false },
      },
    }));
  } catch (error) {
    usageError(error instanceof Error ? error.message : String(error));
  }
  const repeat = Number(values.repeat);
  if (!Number.isInteger(repeat) || repeat < 1) {
    usageError('--repeat takes a whole number of 1 or more.');
  }
  let configs: Config[];
  try {
    configs = values.config.map(parseConfig);
  } catch (error) {
    usageError(error instanceof Error ? error.message : String(error));
  }
  if (!values['dry-run'] && configs.length === 0) {
    usageError('Name at least one config with --config.');
  }
  return { caseIds: values.case, configs, repeat, dryRun: values['dry-run'] };
}

function selectCases(all: Case[], ids: string[]): Case[] {
  const unknown = ids.filter((id) => !all.some((one) => one.id === id));
  if (unknown.length > 0) {
    usageError(
      `No case named ${unknown.join(', ')} in ${CASES_DIR}. The cases: ${all.map(({ id }) => id).join(', ')}.`,
    );
  }
  return ids.length === 0 ? all : all.filter(({ id }) => ids.includes(id));
}

const root = findRepoRoot(import.meta.dirname);
const brief = briefOf(readFileSync(path.join(root, BRIEF_SKILL), 'utf8'));
const skill = lensSkill(
  readFileSync(path.join(root, LENS_TABLE_SKILL), 'utf8'),
  LENS,
);

// Every checkout of this repository, the main one and each worktree.
const checkouts = () => [
  root,
  ...git(root, ['worktree', 'list', '--porcelain'])
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => line.slice('worktree '.length)),
];

/** Builds a case's checkout in a folder of its own, and removes it after. */
async function withCheckout<T>(
  evalCase: Case,
  action: (checkout: Checkout) => T | Promise<T>,
): Promise<T> {
  const dir = mkdtempSync(path.join(tmpdir(), 'lens-eval-'));
  try {
    return await action(
      createCheckout({ source: root, overlayFrom: root, evalCase, dir }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

type HarnessExit = {
  stdout: string;
  stderr: string;
  /** How the harness ended, when it didn't exit with 0. */
  failure?: string;
};

/** Runs a harness with the prompt on stdin, and resolves to what it printed. */
function runHarness(
  file: string,
  args: string[],
  options: { cwd: string; env: Record<string, string>; input: string },
): Promise<HarnessExit> {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: RUN_TIMEOUT_MS,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
    child.on('error', reject);
    child.on('close', (code, signal) => {
      const failure =
        code === 0
          ? undefined
          : signal
            ? `was stopped by ${signal}, after ${RUN_TIMEOUT_MS / 60_000} minutes at most`
            : `exited with ${code}`;
      resolve({ stdout, stderr, failure });
    });
    child.stdin.end(options.input);
  });
}

// Why a harness failed, in one line: the end of what it wrote to stderr, or,
// for a harness that reports its error on stdout, what its adapter reads there.
function failureReason(
  { stdout, stderr }: HarnessExit,
  parse: () => unknown,
): string {
  const lastLines = stderr.trim().split('\n').slice(-3).join(' | ');
  if (lastLines !== '') return lastLines.slice(-500);
  try {
    parse();
  } catch (error) {
    if (error instanceof Error && !(error instanceof SyntaxError)) {
      return error.message;
    }
  }
  return stdout.trim().slice(-500) || 'it printed nothing';
}

const versions = new Map<Harness, string>();
function harnessVersion(harness: Harness): string {
  let version = versions.get(harness);
  if (version === undefined) {
    const { file, versionArgs } = ADAPTERS[harness];
    version = execFileSync(file, versionArgs, { encoding: 'utf8' }).trim();
    versions.set(harness, version);
  }
  return version;
}

function runAgent(
  evalCase: Case,
  config: Config,
  denyRead: string[],
): Promise<RunResult> {
  const adapter = ADAPTERS[config.harness];
  const version = harnessVersion(config.harness);
  return withCheckout(evalCase, async ({ dir, base, commits }) => {
    const startedAt = new Date();
    const args = adapter.args(config, { denyRead });
    const exit = await runHarness(adapter.file, args, {
      cwd: dir,
      env: runEnv(adapter, process.env, root),
      input: buildPrompt({ brief, skill, base, commits }),
    });
    const parse = () => adapter.parse(exit.stdout, config);
    if (exit.failure !== undefined) {
      throw new Error(
        `${adapter.file} ${exit.failure}: ${failureReason(exit, parse)}`,
      );
    }
    return {
      harnessVersion: version,
      ...parse(),
      startedAt: startedAt.toISOString(),
      durationMs: Date.now() - startedAt.getTime(),
    };
  });
}

/** Prints what a lens would get for each case, and starts no agent. */
async function dryRun(cases: Case[]) {
  for (const evalCase of cases) {
    await withCheckout(evalCase, ({ dir, base, commits }) => {
      console.log(`\n== ${evalCase.id}: ${evalCase.description}`);
      console.log(commits);
      console.log(git(dir, ['diff', '--stat', base]));
      const { expected } = evalCase;
      if (!expected) {
        console.log('A clean case: no finding expected.');
        return;
      }
      const [from, to] = expected.lines;
      console.log(
        `Expected: ${expected.severity} at ${expected.file}:${from}-${to}, naming one of: ${expected.keywords.join(', ')}`,
      );
      const lines = git(dir, ['show', `HEAD:${expected.file}`]).split('\n');
      for (let line = from; line <= to; line++) {
        console.log(`${String(line).padStart(5)}  ${lines[line - 1] ?? ''}`);
      }
    });
  }
  console.log('\n== The prompt, with <base> and <commits> for the checkout:');
  console.log(
    buildPrompt({ brief, skill, base: '<base>', commits: '<commits>' }),
  );
}

async function main() {
  const { caseIds, configs, repeat, dryRun: isDryRun } = readArgs();
  const cases = selectCases(loadCases(path.join(root, CASES_DIR)), caseIds);
  if (isDryRun) return dryRun(cases);

  // What a run tests besides its config. The prompt goes in without the
  // checkout's base and commits, which follow from the rest.
  const setup = overlayDigest(root);
  const prompt = buildPrompt({ brief, skill, base: '', commits: '' });
  const plan: Plan = {
    cases,
    configs,
    repeat,
    runsDir: path.join(root, RUNS_DIR),
    inputsOf: ({ base, head, plant }) =>
      inputsDigest([setup, prompt, base, head, plant ?? '']),
  };

  let denyRead: string[];
  try {
    denyRead = deniedReads({
      checkouts: checkouts(),
      home: homedir(),
      tmp: tmpdir(),
      env: process.env,
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
    return;
  }
  const outcome = await runMissing(
    plan,
    (evalCase, config) => runAgent(evalCase, config, denyRead),
    console.log,
  );
  const graded = gradeStored(plan);

  console.log(
    `\nStarted ${outcome.started} agent(s); ${outcome.alreadyStored} run(s) were already stored.\n`,
  );
  for (const line of resultLines(
    cases.map(({ id }) => id),
    configs.map(configLabel),
    graded,
  )) {
    console.log(line);
  }
  const failed = graded.filter(({ pass }) => !pass);
  if (failed.length > 0) {
    console.log('\nRuns that did not pass:');
    for (const { label, reason } of failed)
      console.log(`  ${label}: ${reason}`);
  }
  if (outcome.failures.length > 0) {
    console.error(
      '\nRuns that ended without a report, and are not stored. An agent sandbox hides the harness logins, so start the eval from a normal terminal:',
    );
    for (const failure of outcome.failures) console.error(`  ${failure}`);
    process.exitCode = 1;
  }
}

await main();
