import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { findRepoRoot } from '../../checks/repoRoot.ts';
import {
  attributeBytes,
  mergeBytes,
  reportLines,
  type SourceMap,
} from './bundleReport.ts';

// `npm run bundle:report`: builds the app with sourcemaps into a temporary
// folder, so dist/ stays without them, and prints how many minified bytes of
// JavaScript each package adds to the build, largest first. It covers every
// chunk, route chunks included, not only the first-load JavaScript that
// `npm run bundle:check` measures.

const root = findRepoRoot(import.meta.dirname);
const out = mkdtempSync(path.join(tmpdir(), 'bundle-report-'));

try {
  // `vite` is on the PATH of an npm script. Vite writes its errors to stderr.
  execFileSync(
    'vite',
    ['build', '--sourcemap', '--outDir', out, '--emptyOutDir'],
    { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] },
  );

  const chunks = readdirSync(out, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.js'))
    .map((file) => path.join(out, file));
  if (chunks.length === 0) {
    throw new Error('The build wrote no JavaScript, so nothing was measured.');
  }

  // A chunk with no sourcemap, such as the bundler's runtime, is all unmapped.
  const bytesByChunk = chunks.map((chunk) =>
    attributeBytes(
      readFileSync(chunk, 'utf8'),
      existsSync(`${chunk}.map`)
        ? (JSON.parse(readFileSync(`${chunk}.map`, 'utf8')) as SourceMap)
        : { sources: [], mappings: '' },
    ),
  );

  console.log('Minified JavaScript of the build, in bytes, by package:');
  for (const line of reportLines(mergeBytes(bytesByChunk)))
    console.log(`  ${line}`);
} finally {
  rmSync(out, { recursive: true, force: true });
}
