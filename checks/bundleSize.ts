// The pure core of the first-load JavaScript budget (Dependencies Standard,
// "Bundle size"): which files dist/index.html loads, and whether their
// gzipped total is within the budget, and whether the budget has room to
// lower. checkBundleSize.ts feeds it.

/**
 * The most gzipped JavaScript bytes `dist/index.html` may load: the total
 * measured when it was set, rounded up to the next 10 KB (1 KB is 1,000 bytes).
 * Raise it, or lower it after a change that shrinks the total, only as the
 * Dependencies Standard says.
 */
export const BUDGET_BYTES = 220_000;

const STEP_BYTES = 10_000;

export type FileSize = { file: string; bytes: number };

export type BundleSize = {
  total: number;
  budget: number;
  over: boolean;
  /** The budget to set when the total, rounded up to the next 10 KB, is below it. */
  lowerTo: number | undefined;
  lines: string[];
};

/** The attribute `name` of a tag's attribute text, whichever way it is quoted. */
function attribute(attributes: string, name: string): string | undefined {
  const match = attributes.match(
    new RegExp(
      `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`,
      'i',
    ),
  );
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

/** The JavaScript file that a `<script>` or `<link>` tag loads at first, if any. */
function loadedFile(tag: string, attributes: string): string | undefined {
  if (tag.toLowerCase() === 'script') {
    return attribute(attributes, 'type')?.toLowerCase() === 'module'
      ? attribute(attributes, 'src')
      : undefined;
  }
  const rel = attribute(attributes, 'rel')?.toLowerCase().split(/\s+/);
  return rel?.includes('modulepreload')
    ? attribute(attributes, 'href')
    : undefined;
}

/**
 * The JavaScript files a page loads at first: the `src` of each
 * `<script type="module">` and the `href` of each `<link rel="modulepreload">`
 * in `html`, each once, in document order.
 */
export function bundleFiles(html: string): string[] {
  const files: string[] = [];
  for (const [, tag, attributes] of html.matchAll(
    /<(script|link)\b([^>]*)>/gi,
  )) {
    const file = loadedFile(tag, attributes);
    if (file && !files.includes(file)) files.push(file);
  }
  return files;
}

const formatBytes = (count: number) => count.toLocaleString('en-US');

/**
 * The total of `files`, compared with `budget`, and the lines that print them:
 * each file's size, largest first, the total and the budget. `lowerTo` is the
 * total rounded up to the next 10 KB when that is below `budget`.
 */
export function checkBundleSize(
  files: readonly FileSize[],
  budget: number,
): BundleSize {
  const total = files.reduce((sum, { bytes }) => sum + bytes, 0);
  const width = formatBytes(Math.max(total, budget)).length;
  const lines = [
    ...[...files]
      .sort((a, b) => b.bytes - a.bytes)
      .map(
        ({ file, bytes }) => `${formatBytes(bytes).padStart(width)}  ${file}`,
      ),
    `${formatBytes(total).padStart(width)}  total, gzipped`,
    `${formatBytes(budget).padStart(width)}  budget`,
  ];
  const rounded = Math.ceil(total / STEP_BYTES) * STEP_BYTES;
  return {
    total,
    budget,
    over: total > budget,
    lowerTo: rounded < budget ? rounded : undefined,
    lines,
  };
}
