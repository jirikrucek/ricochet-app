// The pure core of the triage covers check: every tracked file matches a
// name in the Covers column of the Type table in
// docs/guides/triage-guide.md, so the issue type check in the same guide never
// stops on a file no type covers (#365). checkDocReferences.ts feeds it.

import { cellsOf, withoutCodeBlocks } from './docReferences.ts';

const backticked = (text: string) =>
  [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]);

// The heading of the section that holds the Type table.
const TYPE_HEADING = '## Type';

// The text of the TYPE_HEADING section, up to the next heading of any level,
// so a table in a subsection doesn't count.
function typeSection(guide: string) {
  const lines = withoutCodeBlocks(guide).split('\n');
  const start = lines.findIndex((line) => line.trimEnd() === TYPE_HEADING);
  if (start === -1) return undefined;
  const end = lines.findIndex(
    (line, index) => index > start && /^#{1,6} /.test(line),
  );
  return lines.slice(start + 1, end === -1 ? undefined : end);
}

/**
 * The names the Covers column of the guide's Type table puts in backticks.
 * A cell that says "app files" also names the files the section's
 * `**app files** (...)` list puts in backticks. Throws when the guide has
 * no such table, so a renamed heading or column can't pass by naming
 * nothing.
 */
export function coveringNames(guide: string): string[] {
  const section = typeSection(guide);
  if (!section)
    throw new Error(`the triage guide has no "${TYPE_HEADING}" section`);
  const text = section.join('\n');
  const appFiles = backticked(
    text.match(/\*\*app files\*\* \(([^)]*)\)/)?.[1] ?? '',
  );

  const names: string[] = [];
  // The Covers column of the table being read: undefined outside a table
  // and on its header row, -1 in a table without the column.
  let column: number | undefined;
  for (const line of section) {
    if (!line.trimStart().startsWith('|')) {
      column = undefined;
      continue;
    }
    const cells = cellsOf(line);
    if (column === undefined) {
      column = cells.indexOf('Covers');
      continue;
    }
    const cell = cells[column];
    if (!cell || /^:?-+:?$/.test(cell)) continue;
    names.push(...backticked(cell));
    if (/\bapp files\b/.test(cell)) {
      if (appFiles.length === 0) {
        throw new Error(
          'a Covers cell says "app files", but the Type section has no **app files** (...) list',
        );
      }
      names.push(...appFiles);
    }
  }
  if (names.length === 0) {
    throw new Error(
      `the "${TYPE_HEADING}" section of the triage guide has no table with a Covers column that names a path`,
    );
  }
  return [...new Set(names)];
}

/**
 * Whether a name from a Covers cell covers a tracked file, given as a path
 * relative to the repository root:
 *
 * - a folder, ending in `/` (`src/`, `openspec/specs/`), covers every file
 *   under it;
 * - a file (`package.json`, `openspec/config.yaml`, `CODEOWNERS`) covers
 *   itself;
 * - a tool, a bare word with no `.` or `/` (`vite`, `tsconfig`), covers
 *   every root file named after it and a dot (`vite.config.ts`,
 *   `tsconfig.app.json`).
 */
export function covers(name: string, file: string): boolean {
  if (name.endsWith('/')) return file.startsWith(name);
  if (file === name) return true;
  return (
    !/[./]/.test(name) && !file.includes('/') && file.startsWith(`${name}.`)
  );
}

/** The tracked files no name covers, in the order given. */
export function uncoveredFiles(
  files: readonly string[],
  names: readonly string[],
): string[] {
  return files.filter((file) => !names.some((name) => covers(name, file)));
}
