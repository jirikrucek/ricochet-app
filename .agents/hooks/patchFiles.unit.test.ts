import { describe, expect, it } from 'vitest';

import { patchFiles } from './patchFiles.ts';

describe('patchFiles', () => {
  it('lists the files a Codex patch touches', () => {
    const patch = [
      '*** Begin Patch',
      '*** Update File: src/a.unit.test.ts',
      '@@',
      '-  expect(a).toBe(1);',
      '*** Add File: src/b.unit.test.ts',
      '+test',
      '*** Delete File: tests/e2e/c.spec.ts',
      '*** Update File: src/d.ts',
      '*** Move to: src/e.ts',
      '*** End Patch',
    ].join('\n');

    expect(patchFiles(patch)).toEqual([
      'src/a.unit.test.ts',
      'src/b.unit.test.ts',
      'tests/e2e/c.spec.ts',
      'src/d.ts',
      'src/e.ts',
    ]);
  });

  it('reads an indented header', () => {
    expect(patchFiles('  *** Update File: src/a.unit.test.ts  ')).toEqual([
      'src/a.unit.test.ts',
    ]);
  });

  it('ignores a header line inside a hunk', () => {
    expect(patchFiles('+*** Update File: src/a.unit.test.ts')).toEqual([]);
  });
});
