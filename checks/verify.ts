import { spawnSync } from 'node:child_process';

import { findRepoRoot } from './repoRoot.ts';
import { reportLines, runChecks, verifyChecks } from './verifyChecks.ts';
import { startVerifyRecord } from './verifyRecord.ts';

// `npm run verify`: runs every check in verifyChecks.ts, keeps going after a
// failure, then prints an OK or NOK line per check and exits non-zero when
// any failed. A check's own output scrolls by while it runs, so the summary
// at the end is what to read. Needs Docker (AGENTS.md, Definition of Done).
// The outcome is recorded for `npm run checklist:tick` (verifyRecord.ts).

const recordOutcome = startVerifyRecord(findRepoRoot(import.meta.dirname));

const results = runChecks(verifyChecks, (name) => {
  console.log(`\n=== npm run ${name} ===`);
  const { error, signal, status } = spawnSync('npm', ['run', name], {
    stdio: 'inherit',
  });
  if (error) return 'did not start';
  return status ?? `killed by ${signal}`;
});

console.log('\n=== npm run verify ===');
for (const line of reportLines(results)) console.log(line);

const failed = results.filter(({ ok }) => !ok);
recordOutcome(failed.length === 0);
if (failed.length > 0) {
  console.error(
    `\n${failed.length} of ${results.length} checks failed: ${failed.map(({ name }) => name).join(', ')}`,
  );
  process.exit(1);
}
console.log(`\nAll ${results.length} checks passed.`);
