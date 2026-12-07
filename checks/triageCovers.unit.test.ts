import { describe, expect, it } from 'vitest';

import { coveringNames, covers, uncoveredFiles } from './triageCovers';

const guide = (...typeSection: string[]) =>
  [
    '# Triage Guide',
    '',
    '| Group | Labels |',
    '| ----- | ------ |',
    '| `outside` | `not-a-cover` |',
    '',
    '## Labels',
    '',
    '### Type',
    '',
    ...typeSection,
    '',
    '### Turn',
    '',
    '| Label | Covers |',
    '| ----- | ------ |',
    '| `later` | `turn-table/` |',
  ].join('\n');

const table = [
  '| Label | Meaning | Covers | Color |',
  '| ----- | ------- | ------ | ----- |',
  '| `docs` | Docs | `docs/`, `README.md` | `0075ca` |',
  '| `config` | Tools | Tool configs (`vite`, `tsconfig`), `CODEOWNERS` | `c5def5` |',
];

describe('coveringNames', () => {
  it('reads the backticked names of the Type table’s Covers column only', () => {
    expect(coveringNames(guide(...table))).toEqual([
      'docs/',
      'README.md',
      'vite',
      'tsconfig',
      'CODEOWNERS',
    ]);
  });

  it('adds the app files list to a cell that says "app files"', () => {
    expect(
      coveringNames(
        guide(
          'The **app files** (`src/`, `index.html`) take one label.',
          '',
          '| Label | Covers |',
          '| ----- | ------ |',
          '| `bug` | App behaves wrongly: app files |',
          '| `feature` | app files, `openspec/specs/` |',
        ),
      ),
    ).toEqual(['src/', 'index.html', 'openspec/specs/']);
  });

  it('ignores a table in a code block', () => {
    expect(
      coveringNames(
        guide(
          '```',
          '| Label | Covers |',
          '| - | `fenced/` |',
          '```',
          ...table,
        ),
      ),
    ).not.toContain('fenced/');
  });

  it('ignores a table in a subsection of the Type section', () => {
    expect(
      coveringNames(
        guide(
          ...table,
          '',
          '#### Sub',
          '',
          '| Label | Covers |',
          '| - | - |',
          '| `a` | `sub/` |',
        ),
      ),
    ).not.toContain('sub/');
  });

  it('throws when the guide has no Type section', () => {
    expect(() => coveringNames('# Triage Guide\n')).toThrow(/"### Type"/);
  });

  it('throws when the Type section sits at another heading level', () => {
    expect(() =>
      coveringNames(guide(...table).replace('### Type', '## Type')),
    ).toThrow(/"### Type"/);
  });

  it('throws when the Type section has no Covers column', () => {
    expect(() =>
      coveringNames(guide('| Label | Files |', '| - | - |', '| `a` | `b/` |')),
    ).toThrow(/Covers column/);
  });

  it('throws when a cell says "app files" and no list defines them', () => {
    expect(() =>
      coveringNames(
        guide('| Label | Covers |', '| - | - |', '| `a` | app files |'),
      ),
    ).toThrow(/app files/);
  });
});

describe('covers', () => {
  it('covers every file under a folder', () => {
    expect(covers('docs/', 'docs/guides/triage-guide.md')).toBe(true);
    expect(covers('openspec/specs/', 'openspec/specs/a/spec.md')).toBe(true);
    expect(covers('openspec/specs/', 'openspec/config.yaml')).toBe(false);
    expect(covers('docs/', 'docs.md')).toBe(false);
  });

  it('covers a file by its exact path', () => {
    expect(covers('package.json', 'package.json')).toBe(true);
    expect(covers('openspec/config.yaml', 'openspec/config.yaml')).toBe(true);
    expect(covers('CODEOWNERS', 'CODEOWNERS')).toBe(true);
    expect(covers('vite', 'vite')).toBe(true);
    expect(covers('package.json', 'package.json.bak')).toBe(false);
    expect(covers('package.json', 'src/package.json')).toBe(false);
  });

  it('covers the root files named after a tool and a dot', () => {
    expect(covers('vite', 'vite.config.ts')).toBe(true);
    expect(covers('tsconfig', 'tsconfig.app.json')).toBe(true);
    expect(covers('vite', 'vitest.config.ts')).toBe(false);
    expect(covers('vite', 'src/vite.config.ts')).toBe(false);
  });
});

describe('uncoveredFiles', () => {
  it('names each file no name covers', () => {
    expect(
      uncoveredFiles(
        ['docs/a.md', 'vite.config.ts', '.nvmrc', 'CODEOWNERS', 'lib/x.ts'],
        ['docs/', 'vite', 'CODEOWNERS'],
      ),
    ).toEqual(['.nvmrc', 'lib/x.ts']);
  });
});
