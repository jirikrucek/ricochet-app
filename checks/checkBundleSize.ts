import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

import { BUDGET_BYTES, bundleFiles, checkBundleSize } from './bundleSize.ts';
import { findRepoRoot } from './repoRoot.ts';

// Fails when the JavaScript that dist/index.html loads at first, gzipped, is
// over BUDGET_BYTES (checks/bundleSize.ts), or leaves room to lower it by 10 KB
// or more. Run it after `npm run build`.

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

const { total, budget, over, lowerTo, lines } = checkBundleSize(
  sizes,
  BUDGET_BYTES,
);

console.log('JavaScript that dist/index.html loads at first, in bytes:');
for (const line of lines) console.log(`  ${line}`);

if (over) {
  console.error(
    `\nThe total is ${(total - budget).toLocaleString('en-US')} bytes over the budget. Run npm run bundle:report -- --against origin/main to see which package grew, and read "Bundle size" in docs/standards/dependencies-standard.md before raising the budget.`,
  );
  process.exit(1);
}

if (lowerTo !== undefined) {
  console.error(
    `\nThe total, rounded up to the next 10 KB, is ${lowerTo.toLocaleString('en-US')} bytes, below the budget of ${budget.toLocaleString('en-US')}. Set BUDGET_BYTES in checks/bundleSize.ts to ${lowerTo.toLocaleString('en-US').replace(/,/g, '_')}, as "Bundle size" in docs/standards/dependencies-standard.md says.`,
  );
  process.exit(1);
}
