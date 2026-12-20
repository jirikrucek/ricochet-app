import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

import { BUDGET_BYTES, bundleFiles, checkBundleSize } from './bundleSize.ts';
import { findRepoRoot } from './repoRoot.ts';

// Fails when the JavaScript that dist/index.html loads at first, gzipped, is
// over BUDGET_BYTES (checks/bundleSize.ts). Run it after `npm run build`.

const dist = path.join(findRepoRoot(import.meta.dirname), 'dist');

let html: string;
try {
  html = readFileSync(path.join(dist, 'index.html'), 'utf8');
} catch {
  console.error(`${dist}/index.html is missing: run npm run build first.`);
  process.exit(1);
}

const names = bundleFiles(html);
if (names.length === 0) {
  console.error(
    'dist/index.html has no <script type="module"> or <link rel="modulepreload">, so nothing was measured.',
  );
  process.exit(1);
}

const sizes = names.map((file) => {
  try {
    return {
      file,
      bytes: gzipSync(readFileSync(path.join(dist, file))).length,
    };
  } catch {
    console.error(`dist/index.html loads ${file}, which is not in dist/.`);
    return process.exit(1);
  }
});

const { total, budget, over, lines } = checkBundleSize(sizes, BUDGET_BYTES);

console.log('JavaScript that dist/index.html loads at first, in bytes:');
for (const line of lines) console.log(`  ${line}`);

if (over) {
  console.error(
    `\nThe total is ${(total - budget).toLocaleString('en-US')} bytes over the budget. Run npm run bundle:report -- --against origin/main to see which package grew, and read "Bundle size" in docs/standards/dependencies-standard.md before raising the budget.`,
  );
  process.exit(1);
}
