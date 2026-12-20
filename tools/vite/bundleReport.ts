// The pure core of `npm run bundle:report`: decodes a chunk's sourcemap and
// attributes each of the chunk's minified bytes to the package whose source
// produced it. reportBundle.ts feeds it.

export type SourceMap = { sources: string[]; mappings: string };

/** Where bytes go that come from no package: the app's own code and bundler helpers. */
export const APP_CODE = 'app code';
/** Where bytes go that the sourcemap maps to no source. */
export const UNMAPPED = '(unmapped)';

const BASE64 =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** The numbers of one sourcemap segment, each a base64 variable-length quantity. */
function decodeSegment(segment: string): number[] {
  const values: number[] = [];
  let value = 0;
  let shift = 0;
  for (const char of segment) {
    const digit = BASE64.indexOf(char);
    if (digit < 0)
      throw new Error(`Invalid base64 digit ${char} in a sourcemap.`);
    value += (digit & 31) * 2 ** shift;
    if (digit & 32) {
      shift += 5;
    } else {
      values.push(value % 2 === 1 ? -(value - 1) / 2 : value / 2);
      value = 0;
      shift = 0;
    }
  }
  return values;
}

/**
 * The package a source file belongs to: the folder after its last
 * `node_modules/`, with its scope, such as `@sentry/core`. Any other source
 * is the app's own code.
 */
export function packageOf(source: string): string {
  const parts = source.replaceAll('\\', '/').split('/');
  const at = parts.lastIndexOf('node_modules');
  if (at < 0 || at + 1 >= parts.length) return APP_CODE;
  const name = parts[at + 1];
  return name.startsWith('@') && at + 2 < parts.length
    ? `${name}/${parts[at + 2]}`
    : name;
}

/**
 * The bytes of `code`, a minified chunk, by package. A segment of `map` owns
 * the bytes from its column to the next segment's column, or to the end of its
 * line, and the line break counts as one byte of the last segment. Bytes
 * before a line's first segment, and segments with no source, are unmapped.
 * The bytes returned add up to the bytes of `code`.
 */
export function attributeBytes(
  code: string,
  map: SourceMap,
): Map<string, number> {
  const bytes = new Map<string, number>();
  const add = (owner: string, text: string) =>
    bytes.set(owner, (bytes.get(owner) ?? 0) + Buffer.byteLength(text));

  const lines = code.split('\n');
  const mappings = map.mappings.split(';');
  let source = 0;
  lines.forEach((text, index) => {
    const line = index < lines.length - 1 ? `${text}\n` : text;
    let column = 0;
    const segments = (mappings[index] ?? '')
      .split(',')
      .filter(Boolean)
      .map((segment) => {
        const [columnDelta, sourceDelta] = decodeSegment(segment);
        column += columnDelta;
        if (sourceDelta === undefined) return { column, owner: UNMAPPED };
        source += sourceDelta;
        const file = map.sources[source];
        if (file === undefined) {
          throw new Error(
            `A sourcemap segment names source ${source}, which does not exist.`,
          );
        }
        return { column, owner: packageOf(file) };
      });

    const first = segments[0]?.column ?? line.length;
    if (first > 0) add(UNMAPPED, line.slice(0, first));
    segments.forEach(({ column: start, owner }, at) => {
      add(owner, line.slice(start, segments[at + 1]?.column ?? line.length));
    });
  });
  return bytes;
}

/** The bytes of several chunks, added up by owner. */
export function mergeBytes(
  all: readonly Map<string, number>[],
): Map<string, number> {
  const merged = new Map<string, number>();
  for (const bytes of all) {
    for (const [owner, count] of bytes) {
      merged.set(owner, (merged.get(owner) ?? 0) + count);
    }
  }
  return merged;
}

/** One line per owner, largest first, then the total. */
export function reportLines(bytes: ReadonlyMap<string, number>): string[] {
  const total = [...bytes.values()].reduce((sum, count) => sum + count, 0);
  const width = total.toLocaleString('en-US').length;
  const line = (count: number, label: string) =>
    `${count.toLocaleString('en-US').padStart(width)}  ${label}`;
  return [
    ...[...bytes]
      .sort(([nameA, a], [nameB, b]) => b - a || nameA.localeCompare(nameB))
      .map(([owner, count]) => line(count, owner)),
    line(total, 'total, minified'),
  ];
}

/**
 * A comparison of two builds: one line per owner in either build, with its
 * base bytes, current bytes and difference, the largest difference first
 * whether it grew or shrank, then the same three numbers for the total.
 */
export function compareLines(
  base: ReadonlyMap<string, number>,
  current: ReadonlyMap<string, number>,
): string[] {
  const sum = (bytes: ReadonlyMap<string, number>) =>
    [...bytes.values()].reduce((total, count) => total + count, 0);
  const number = (count: number) => count.toLocaleString('en-US');
  const difference = (count: number) =>
    count > 0 ? `+${number(count)}` : number(count);

  const rows = [...new Set([...base.keys(), ...current.keys()])]
    .map((owner) => {
      const before = base.get(owner) ?? 0;
      const after = current.get(owner) ?? 0;
      return { owner, before, after, change: after - before };
    })
    .sort(
      (a, b) =>
        Math.abs(b.change) - Math.abs(a.change) ||
        a.owner.localeCompare(b.owner),
    )
    .map(({ owner, before, after, change }) => [
      number(before),
      number(after),
      difference(change),
      owner,
    ]);
  const [baseTotal, currentTotal] = [sum(base), sum(current)];
  const total = [
    number(baseTotal),
    number(currentTotal),
    difference(currentTotal - baseTotal),
    'total, minified',
  ];

  const header = ['base', 'current', 'difference', 'package'];
  const widths = [0, 1, 2].map((column) =>
    Math.max(...[header, ...rows, total].map((row) => row[column].length)),
  );
  const format = (row: string[]) =>
    `${row
      .slice(0, 3)
      .map((cell, column) => cell.padStart(widths[column]))
      .join('  ')}  ${row[3]}`;
  return [header, ...rows, total].map(format);
}
