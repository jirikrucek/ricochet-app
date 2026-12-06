import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = join(import.meta.dirname, 'check-overrides.mjs');

type Declared = Record<string, string>;
interface LockPackage {
  name?: string;
  dependencies?: Declared;
  optionalDependencies?: Declared;
  peerDependencies?: Declared;
  os?: string[];
}

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'check-overrides-'));
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

// Runs the script on a package.json and package-lock.json pair built from the
// two arguments, and returns its exit code, its Markdown output and the
// package.json it left behind. `packages` maps a lockfile location to the
// package installed there.
function check(
  packageJson: Record<string, unknown>,
  packages: Record<string, LockPackage>,
  ...flags: string[]
) {
  const packagePath = join(directory, 'package.json');
  const original = `${JSON.stringify(packageJson, null, 2)}\n`;
  writeFileSync(packagePath, original);
  writeFileSync(
    join(directory, 'package-lock.json'),
    JSON.stringify({ lockfileVersion: 3, packages: { '': {}, ...packages } }),
  );
  const { status, stdout, stderr } = spawnSync(
    'node',
    [script, ...flags, packagePath],
    { encoding: 'utf8' },
  );
  const after = readFileSync(packagePath, 'utf8');
  return {
    status,
    stdout,
    stderr,
    original,
    after,
    packageJson: JSON.parse(after) as Record<string, unknown>,
  };
}

// The table row the script printed for an override label.
function rowOf(stdout: string, label: string) {
  return stdout.split('\n').find((line) => line.startsWith(`| \`${label}\``));
}

describe('check-overrides', () => {
  it('reports an override no package depends on as unused and removes it with --fix', () => {
    const packageJson = { overrides: { orphan: '^1.0.0' } };
    const packages = {
      'node_modules/a': { dependencies: { other: '^1.0.0' } },
    };

    const report = check(packageJson, packages);
    expect(report.status).toBe(0);
    expect(rowOf(report.stdout, 'orphan')).toContain('| unused |');
    expect(report.stdout).toContain('1 of 1 can be removed: `orphan`.');
    expect(report.after).toBe(report.original);

    const fixed = check(packageJson, packages, '--fix');
    expect(fixed.stdout).toContain('1 of 1 removed: `orphan`.');
    expect(fixed.packageJson).not.toHaveProperty('overrides');
  });

  it('reports an override that contains every declared range as redundant and removes it with --fix', () => {
    const packageJson = { overrides: { foo: '^2.0.0', bar: '^1.0.0' } };
    const packages = {
      'node_modules/a': { dependencies: { foo: '^2.1.0', bar: '^1.0.0' } },
      'node_modules/b': { dependencies: { foo: '~2.3.0' } },
      'node_modules/c': { dependencies: { bar: '^2.0.0' } },
    };

    const report = check(packageJson, packages);
    expect(rowOf(report.stdout, 'foo')).toContain('| redundant |');
    expect(rowOf(report.stdout, 'bar')).toContain('| needed |');

    const fixed = check(packageJson, packages, '--fix');
    expect(fixed.packageJson.overrides).toEqual({ bar: '^1.0.0' });
  });

  it('keeps an override when a declared range reaches outside it', () => {
    const packageJson = { overrides: { foo: '^2.0.0' } };
    const packages = {
      'node_modules/a': { dependencies: { foo: '^2.1.0' } },
      'node_modules/b': { dependencies: { foo: '>=1.0.0' } },
    };

    const report = check(packageJson, packages, '--fix');
    expect(rowOf(report.stdout, 'foo')).toContain('| needed |');
    expect(report.stdout).toContain('Every override is still needed.');
    expect(report.stdout).toContain('Overrides a wider range: b `>=1.0.0`.');
    expect(report.after).toBe(report.original);
  });

  it('keeps an override when the only wider range comes from a package another OS installs', () => {
    const packageJson = { overrides: { foo: '^2.0.0' } };
    const packages = {
      'node_modules/a': { dependencies: { foo: '^2.1.0' } },
      'node_modules/a-darwin': {
        os: ['darwin'],
        optionalDependencies: { foo: '^1.0.0' },
      },
    };

    const report = check(packageJson, packages, '--fix');
    expect(rowOf(report.stdout, 'foo')).toContain('| needed |');
    expect(report.stdout).toContain('a-darwin `^1.0.0`');
    expect(report.after).toBe(report.original);
  });

  it('counts a peer dependency as a declared range', () => {
    const report = check(
      { overrides: { foo: '^2.0.0' } },
      { 'node_modules/a': { peerDependencies: { foo: '*' } } },
    );
    expect(rowOf(report.stdout, 'foo')).toContain('| needed |');
  });

  it('ignores the ranges the root package declares itself', () => {
    const report = check(
      { overrides: { foo: '^2.0.0' } },
      { '': { dependencies: { foo: '^1.0.0' } } },
    );
    expect(rowOf(report.stdout, 'foo')).toContain('| unused |');
  });

  it('resolves a $name spec to the range package.json declares', () => {
    const packages = { 'node_modules/a': { dependencies: { foo: '^2.1.0' } } };

    const redundant = check(
      {
        devDependencies: { foo: '^2.0.0' },
        overrides: { foo: '$foo' },
      },
      packages,
    );
    expect(rowOf(redundant.stdout, 'foo')).toContain(
      '| `^2.0.0` | redundant |',
    );

    const needed = check(
      {
        devDependencies: { foo: '^2.2.0' },
        overrides: { foo: '$foo' },
      },
      packages,
    );
    expect(rowOf(needed.stdout, 'foo')).toContain('| `^2.2.0` | needed |');
  });

  describe('a nested override', () => {
    const packages = {
      'node_modules/a': { dependencies: { b: '^1.2.0' } },
      'node_modules/c': { dependencies: { b: '^3.0.0' } },
    };

    it('counts only the dependents named by its parent', () => {
      const report = check({ overrides: { a: { b: '^1.0.0' } } }, packages);
      // c's ^3.0.0 reaches outside ^1.0.0 but c is not a, so it is ignored.
      expect(rowOf(report.stdout, 'a > b')).toContain('| redundant |');

      const wider = check({ overrides: { c: { b: '^1.0.0' } } }, packages);
      expect(rowOf(wider.stdout, 'c > b')).toContain('| needed |');
    });

    it('removes the parent --fix empties, and only then', () => {
      const emptied = check(
        { overrides: { a: { b: '^1.0.0' }, keep: '^1.0.0' } },
        { ...packages, 'node_modules/d': { dependencies: { keep: '^2.0.0' } } },
        '--fix',
      );
      expect(emptied.packageJson.overrides).toEqual({ keep: '^1.0.0' });

      const kept = check(
        { overrides: { a: { b: '^1.0.0', z: '^1.0.0' } } },
        {
          ...packages,
          'node_modules/a': { dependencies: { b: '^1.2.0', z: '^9.0.0' } },
        },
        '--fix',
      );
      expect(kept.packageJson.overrides).toEqual({ a: { z: '^1.0.0' } });
    });

    it('removes the "." spec of a package that also has nested overrides', () => {
      const fixed = check(
        {
          overrides: { a: { '.': '^1.0.0', b: '^9.0.0' } },
        },
        {
          'node_modules/x': { dependencies: { a: '^1.1.0' } },
          'node_modules/a': { dependencies: { b: '^9.1.0' } },
        },
        '--fix',
      );
      expect(fixed.packageJson).not.toHaveProperty('overrides');
    });
  });

  it('keeps an override whose range is not semver', () => {
    const packageJson = {
      overrides: {
        tagged: 'latest',
        linked: 'github:owner/linked#main',
        'url-range': '^1.0.0',
      },
    };
    const packages = {
      'node_modules/a': {
        dependencies: {
          tagged: '^1.0.0',
          linked: '^1.0.0',
          'url-range': 'https://example.com/url-range.tgz',
        },
      },
    };

    const report = check(packageJson, packages, '--fix');
    expect(report.status).toBe(0);
    expect(report.stdout).toContain('Every override is still needed.');
    for (const label of ['tagged', 'linked', 'url-range'])
      expect(rowOf(report.stdout, label)).toContain('| needed |');
    expect(report.after).toBe(report.original);
  });

  it('leaves package.json byte for byte unchanged when nothing is removable', () => {
    // Odd spacing a rewrite through JSON.stringify would normalise.
    const original =
      '{\n    "name": "x",\n  "overrides": {"foo": "^2.0.0"}\n}\n\n';
    const packagePath = join(directory, 'package.json');
    writeFileSync(packagePath, original);
    writeFileSync(
      join(directory, 'package-lock.json'),
      JSON.stringify({
        packages: { '': {}, a: { dependencies: { foo: '*' } } },
      }),
    );

    const { status } = spawnSync('node', [script, '--fix', packagePath], {
      encoding: 'utf8',
    });
    expect(status).toBe(0);
    expect(readFileSync(packagePath, 'utf8')).toBe(original);
  });

  it('reports a package.json without overrides', () => {
    const report = check({ name: 'x' }, {}, '--fix');
    expect(report.stdout).toContain('package.json has no overrides.');
    expect(report.after).toBe(report.original);
  });

  it('rejects an unknown option', () => {
    const report = check({}, {}, '--frobnicate');
    expect(report.status).not.toBe(0);
    expect(report.stderr).toContain('Unknown option --frobnicate');
  });

  it('keeps a backtick, pipe or backslash in a name from breaking the table', () => {
    const name = 'we`ird|na\\me';
    const report = check(
      { overrides: { [name]: '^1.0.0' } },
      { 'node_modules/a': { dependencies: { [name]: '>=1.0.0' } } },
    );

    const rows = report.stdout
      .split('\n')
      .filter((line) => line.startsWith('|'));
    // Header, separator and the one override.
    expect(rows).toHaveLength(3);
    // The cell's code span holds the name with each special character escaped,
    // and no unescaped pipe or backtick ends the cell early.
    expect(rows[2]).toContain('`we ird\\|na\\\\me`');
    const cells = rows[2]?.split(/(?<!\\)\|/).map((cell) => cell.trim());
    expect(cells).toHaveLength(6); // empty edges around four cells
    expect(cells?.[3]).toBe('needed');
    expect(cells?.[4]).toContain('Overrides a wider range:');
  });
});
