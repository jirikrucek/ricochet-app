// The grader of the review lens eval (docs/guides/evals-guide.md): whether a
// lens's report finds a case's planted defect, or leaves a clean diff alone.
// It reads only the report's text, so a changed grader grades stored runs
// again without running an agent.

// From least to most severe, as the brief in
// .agents/skills/assess-through-lenses/SKILL.md names them.
export const SEVERITIES = ['suggestion', 'important', 'critical'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** One finding of a report's findings block. */
export type Finding = {
  file: string;
  /** The first and last line the finding names, when it names any. */
  lines?: [number, number];
  /** Undefined when the block gives none the brief names. */
  severity?: Severity;
  issue: string;
};

/** The finding a planted case expects. */
export type Expected = {
  /** The defect's file, as a path from the repository root. */
  file: string;
  /** The first and last line a finding may name, in the planted file. */
  lines: [number, number];
  /** Lowercase words: a finding's text holds at least one of them. */
  keywords: string[];
  severity: Severity;
};

export type Grade = { pass: boolean; reason: string };

// `Critical` names the same severity as `critical`.
function severityOf(value: unknown): Severity | undefined {
  const name = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return SEVERITIES.find((severity) => severity === name);
}

// `12`, `"12"` and `"12-15"` all name lines.
function linesOf(line: unknown, endLine: unknown): Finding['lines'] {
  const numbers = [line, endLine].flatMap((value) =>
    typeof value === 'number'
      ? [value]
      : typeof value === 'string'
        ? (value.match(/\d+/g) ?? []).map(Number)
        : [],
  );
  if (numbers.length === 0 || !numbers.every(Number.isInteger)) return;
  return [Math.min(...numbers), Math.max(...numbers)];
}

/**
 * The findings of the last fenced `json` block of a report, which the eval's
 * prompt asks every report to end with. Undefined when the report has no such
 * block or the block is not `{"findings": [...]}`, so a report that can't be
 * read never passes as one with no findings.
 */
export function findingsOf(report: string): Finding[] | undefined {
  // A fence starts its line, indented or not, so three backticks inside a
  // finding's text don't end the block.
  const blocks = [
    ...report.matchAll(/^[ \t]*```json[^\n]*\n([\s\S]*?)^[ \t]*```/gm),
  ];
  const last = blocks.at(-1)?.[1];
  if (last === undefined) return;
  let parsed: unknown;
  try {
    parsed = JSON.parse(last);
  } catch {
    return;
  }
  const findings = (parsed as { findings?: unknown } | null)?.findings;
  if (!Array.isArray(findings)) return;
  const isFinding = (finding: unknown): finding is Record<string, unknown> =>
    typeof finding === 'object' && finding !== null;
  // One entry that is no finding makes the whole block unreadable.
  if (!findings.every(isFinding)) return;
  return findings.map((finding) => ({
    file: typeof finding.file === 'string' ? finding.file : '',
    lines: linesOf(finding.line, finding.endLine),
    severity: severityOf(finding.severity),
    issue: typeof finding.issue === 'string' ? finding.issue : '',
  }));
}

// `./src/a.ts` and `src/a.ts` name the same file.
const normalized = (file: string) => file.trim().replace(/^\.\//, '');

const severityStep = (a: Severity, b: Severity) =>
  Math.abs(SEVERITIES.indexOf(a) - SEVERITIES.indexOf(b));

const WORD_CHARACTER = /[a-z0-9]/;

// Whether a text has a keyword. One that starts with a letter or a digit
// counts only at the start of a word, so `sync` doesn't find "async".
function names(text: string, keyword: string): boolean {
  if (!WORD_CHARACTER.test(keyword[0])) return text.includes(keyword);
  for (
    let at = text.indexOf(keyword);
    at !== -1;
    at = text.indexOf(keyword, at + 1)
  ) {
    if (at === 0 || !WORD_CHARACTER.test(text[at - 1])) return true;
  }
  return false;
}

function gradePlanted(expected: Expected, findings: Finding[]): Grade {
  const inFile = findings.filter(
    (finding) => normalized(finding.file) === normalized(expected.file),
  );
  if (inFile.length === 0) {
    return { pass: false, reason: `no finding in ${expected.file}` };
  }
  const [from, to] = expected.lines;
  const atLines = inFile.filter(
    ({ lines }) => lines !== undefined && lines[0] <= to && lines[1] >= from,
  );
  if (atLines.length === 0) {
    return {
      pass: false,
      reason: `no finding at lines ${from}-${to} of ${expected.file}`,
    };
  }
  const named = atLines.filter(({ issue }) =>
    expected.keywords.some((keyword) => names(issue.toLowerCase(), keyword)),
  );
  if (named.length === 0) {
    return {
      pass: false,
      reason: `the findings at lines ${from}-${to} of ${expected.file} name none of: ${expected.keywords.join(', ')}`,
    };
  }
  const found = named.find(
    ({ severity }) =>
      severity !== undefined && severityStep(severity, expected.severity) <= 1,
  );
  if (!found) {
    return {
      pass: false,
      reason: `the defect is found, but as ${named.map(({ severity }) => severity ?? 'no severity').join(', ')}, more than one step from ${expected.severity}`,
    };
  }
  return { pass: true, reason: `found as ${found.severity}` };
}

function gradeClean(findings: Finding[]): Grade {
  // A finding whose severity can't be read counts too, so a severity written
  // another way never passes a clean case.
  const blocking = findings.filter(({ severity }) => severity !== 'suggestion');
  if (blocking.length === 0) {
    return { pass: true, reason: 'no finding above a suggestion' };
  }
  const [first] = blocking;
  return {
    pass: false,
    reason: `${blocking.length} finding(s) that are not suggestions on a clean diff, the first in ${first.file || 'no file'}`,
  };
}

/**
 * Grades one report. A planted case, one with an expected finding, passes
 * when a finding names the defect: at its file, on a line of its window, with
 * one of its keywords, at its severity or one step off. A clean case passes
 * when every finding of the report is a suggestion.
 */
export function grade(expected: Expected | undefined, report: string): Grade {
  const findings = findingsOf(report);
  if (!findings) {
    return { pass: false, reason: 'the report has no findings block' };
  }
  return expected ? gradePlanted(expected, findings) : gradeClean(findings);
}
