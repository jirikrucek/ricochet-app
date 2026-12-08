import path from 'node:path';

import { findRepoRoot } from './repoRoot.ts';
import {
  findChangedVendoredSkills,
  readVendoredSkillLock,
} from './vendoredSkills.ts';

const root = path.resolve(process.argv[2] ?? findRepoRoot(import.meta.dirname));
const hashes = new Map(
  readVendoredSkillLock(root).map(([name, { computedHash }]) => {
    if (!/^[\w][\w.-]*$/.test(name)) {
      throw new Error(
        `skills-lock.json: invalid skill name ${JSON.stringify(name)}`,
      );
    }
    if (
      typeof computedHash !== 'string' ||
      !/^[a-f0-9]{64}$/.test(computedHash)
    ) {
      throw new Error(`skills-lock.json: ${name} has no valid "computedHash"`);
    }
    return [name, computedHash];
  }),
);
const changed = findChangedVendoredSkills(root, hashes);

if (changed.length > 0) {
  console.error(
    `${changed.length} vendored skill(s) differ from skills-lock.json or are missing. See docs/standards/harness-standard.md#editing-skills:`,
  );
  for (const name of changed) console.error(`  /${name}`);
  process.exitCode = 1;
} else {
  console.log(
    `All ${hashes.size} vendored skills match their lockfile hashes within the harness standard's exceptions.`,
  );
}
