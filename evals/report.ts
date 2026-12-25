// What the review lens eval prints (docs/guides/evals-guide.md): the pass
// rate per case and config, and the tokens each config used.
import type { Tokens } from './adapters.ts';

/** One stored run, graded. */
export type GradedRun = {
  caseId: string;
  /** The config's label. */
  config: string;
  pass: boolean;
  tokens: Tokens;
};

// `2/3 (67%)`, or `-` for a case and config without a stored run.
function rate(runs: readonly GradedRun[]): string {
  if (runs.length === 0) return '-';
  const passed = runs.filter(({ pass }) => pass).length;
  return `${passed}/${runs.length} (${Math.round((100 * passed) / runs.length)}%)`;
}

const count = (value: number) => value.toLocaleString('en-US');

/**
 * The result as a table: a row per case, a row for all cases, and the tokens
 * of the runs counted, with a column per config. A cell is the runs that
 * passed out of the runs stored.
 */
export function resultLines(
  caseIds: readonly string[],
  configs: readonly string[],
  runs: readonly GradedRun[],
): string[] {
  const of = (config: string, caseId?: string) =>
    runs.filter(
      (run) =>
        run.config === config &&
        (caseId === undefined || run.caseId === caseId),
    );
  const sum = (config: string, pick: (tokens: Tokens) => number) =>
    count(of(config).reduce((total, run) => total + pick(run.tokens), 0));

  const rows = [
    ['case', ...configs],
    ...caseIds.map((caseId) => [
      caseId,
      ...configs.map((config) => rate(of(config, caseId))),
    ]),
    ['all cases', ...configs.map((config) => rate(of(config)))],
    ['input tokens', ...configs.map((config) => sum(config, (t) => t.input))],
    [
      'of them cached',
      ...configs.map((config) => sum(config, (t) => t.cachedInput)),
    ],
    ['output tokens', ...configs.map((config) => sum(config, (t) => t.output))],
  ];
  const widths = rows[0].map((_, column) =>
    Math.max(...rows.map((row) => row[column].length)),
  );
  return rows.map((row) =>
    row
      .map((cell, column) => cell.padEnd(widths[column]))
      .join('  ')
      .trimEnd(),
  );
}
