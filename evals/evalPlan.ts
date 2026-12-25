// The plan of one start of the review lens eval (docs/guides/evals-guide.md):
// which runs it asks for, which of them are stored already, and how the
// stored ones grade. runEval.ts feeds it the cases, the configs and the
// function that runs one agent.
import { type Config, configLabel } from './adapters.ts';
import type { Case } from './cases.ts';
import { grade } from './grader.ts';
import type { GradedRun } from './report.ts';
import { readRun, type RunKey, type StoredRun, storeRun } from './runs.ts';

export type Plan = {
  cases: readonly Case[];
  configs: readonly Config[];
  /** How many runs each case gets on each config. */
  repeat: number;
  /** The folder of the stored runs. */
  runsDir: string;
  /** The inputs digest of a case's runs (runs.ts). */
  inputsOf(evalCase: Case): string;
};

/** What running one agent gives: a stored run without its key. */
export type RunResult = Omit<StoredRun, keyof RunKey>;

type PlannedRun = { key: RunKey; evalCase: Case };

// Repeat by repeat, so a start that ends early leaves every case with the
// same number of runs, give or take one.
function plannedRuns(plan: Plan): PlannedRun[] {
  const runs: PlannedRun[] = [];
  for (let repeat = 1; repeat <= plan.repeat; repeat++) {
    for (const evalCase of plan.cases) {
      for (const config of plan.configs) {
        const inputs = plan.inputsOf(evalCase);
        runs.push({
          key: { caseId: evalCase.id, config, inputs, repeat },
          evalCase,
        });
      }
    }
  }
  return runs;
}

export const runLabel = ({ caseId, config, repeat }: RunKey) =>
  `${caseId} ${configLabel(config)} #${repeat}`;

export type Outcome = {
  /** The agents started, whether their run ended in a report or failed. */
  started: number;
  /** The planned runs that were stored before this start. */
  alreadyStored: number;
  /** A line per run that ended without a report, which is not stored. */
  failures: string[];
};

/**
 * Runs an agent for every planned run that isn't stored yet, one at a time,
 * and stores what it returns. A run that fails is reported and left unstored,
 * so the next start tries it again.
 */
export async function runMissing(
  plan: Plan,
  run: (evalCase: Case, config: Config) => Promise<RunResult>,
  log: (line: string) => void,
): Promise<Outcome> {
  const outcome: Outcome = { started: 0, alreadyStored: 0, failures: [] };
  for (const { key, evalCase } of plannedRuns(plan)) {
    if (readRun(plan.runsDir, key)) {
      outcome.alreadyStored++;
      continue;
    }
    outcome.started++;
    log(`Running ${runLabel(key)}`);
    try {
      storeRun(plan.runsDir, { ...key, ...(await run(evalCase, key.config)) });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      outcome.failures.push(`${runLabel(key)}: ${reason}`);
    }
  }
  return outcome;
}

/** A graded run, with why it passed or failed. */
export type Graded = GradedRun & { label: string; reason: string };

/** The planned runs that are stored, each graded against its case. */
export function gradeStored(plan: Plan): Graded[] {
  return plannedRuns(plan).flatMap(({ key, evalCase }) => {
    const stored = readRun(plan.runsDir, key);
    if (!stored) return [];
    return [
      {
        caseId: key.caseId,
        config: configLabel(key.config),
        tokens: stored.tokens,
        label: runLabel(key),
        ...grade(evalCase.expected, stored.report),
      },
    ];
  });
}
