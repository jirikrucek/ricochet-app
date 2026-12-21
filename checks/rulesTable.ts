// The pure core of the Rules table budget: the cells of the Rules table in
// AGENTS.md that run over their column's word budget. Every session loads
// AGENTS.md, so each word of the table costs every session, and a cell an
// agent keeps extending ends up stating what a guide already says.

/** The most words a cell of each column of the Rules table may hold. */
export const RULE_CELL_BUDGET: Readonly<Record<string, number>> = {
  Rule: 40,
  Why: 30,
  'Enforced by': 25,
};

export type OverlongCell = {
  line: number;
  rule: string;
  column: string;
  words: number;
  budget: number;
};

// The cells of a Markdown table row, splitting on pipes that no backslash
// escapes.
const cellsOf = (row: string) =>
  row
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());

const wordCount = (cell: string) => cell.split(/\s+/).filter(Boolean).length;

/**
 * The cells over budget in the first table under the `## Rules` heading of
 * an AGENTS.md text. Throws when the heading, its table or a budgeted
 * column is missing, so a renamed section or column can't turn the check
 * off.
 */
export function findOverlongCells(
  agentsText: string,
  budget: Readonly<Record<string, number>> = RULE_CELL_BUDGET,
): OverlongCell[] {
  const lines = agentsText.split('\n');
  const heading = lines.findIndex((line) => /^## Rules\s*$/.test(line));
  if (heading === -1) throw new Error('AGENTS.md has no "## Rules" heading.');
  const start = lines.findIndex(
    (line, index) => index > heading && line.trim().startsWith('|'),
  );
  const nextHeading = lines.findIndex(
    (line, index) => index > heading && /^#{1,2} /.test(line),
  );
  if (start === -1 || (nextHeading !== -1 && start > nextHeading)) {
    throw new Error('The "## Rules" section of AGENTS.md has no table.');
  }
  const columns = cellsOf(lines[start]!);
  const missing = Object.keys(budget).filter(
    (column) => !columns.includes(column),
  );
  if (missing.length > 0) {
    throw new Error(
      `The Rules table in AGENTS.md has no ${missing.join(', ')} column for RULE_CELL_BUDGET in checks/rulesTable.ts. Rename the column back, or update the budget.`,
    );
  }
  const overlong: OverlongCell[] = [];
  for (let index = start + 2; index < lines.length; index++) {
    const row = lines[index]!;
    if (!row.trim().startsWith('|')) break;
    const cells = cellsOf(row);
    cells.forEach((cell, column) => {
      const name = columns[column] ?? '';
      const limit = budget[name];
      const words = wordCount(cell);
      if (limit !== undefined && words > limit) {
        overlong.push({
          line: index + 1,
          rule: cells[0]!.split(/\s+/).slice(0, 8).join(' '),
          column: name,
          words,
          budget: limit,
        });
      }
    });
  }
  return overlong;
}
