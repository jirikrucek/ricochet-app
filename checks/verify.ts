import { spawnSync } from 'node:child_process';

import { reportLines, runChecks, verifyChecks } from './verifyChecks.ts';

// `npm run verify`: runs every check in verifyChecks.ts, keeps going after a
// failure, then prints an OK or NOK line per check and exits non-zero when
// any failed. A check's own output scrolls by while it runs, so the summary
// at the end is what to read. Needs Docker (AGENTS.md, Definition of Done).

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
if (failed.length > 0) {
  console.error(
    `\n${failed.length} of ${results.length} checks failed: ${failed.map(({ name }) => name).join(', ')}`,
  );
  process.exit(1);
}
console.log(`\nAll ${results.length} checks passed.`);
