import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';

// Tailwind compiles a rule for every class name it finds in the files it
// scans, and every visitor downloads that CSS before the page renders. So it
// may scan only the app's own source, not a doc, a skill, a tool or a test
// that names a class (#629).
const root = path.resolve(import.meta.dirname, '../..');
const stylesDir = path.join(root, 'src/styles');
const srcDir = path.join(root, 'src');
const require = createRequire(import.meta.url);

async function sources() {
  const compiler = await compile(
    readFileSync(path.join(stylesDir, 'globals.css'), 'utf8'),
    {
      base: stylesDir,
      // Only the scan limits matter here; the font stylesheets are skipped.
      loadStylesheet: async (id, base) =>
        id === 'tailwindcss'
          ? {
              path: require.resolve('tailwindcss/index.css'),
              base,
              content: readFileSync(
                require.resolve('tailwindcss/index.css'),
                'utf8',
              ),
            }
          : { path: id, base, content: '' },
    },
  );
  return compiler;
}

function isInside(folder: string, file: string) {
  const relative = path.relative(folder, file);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
}

describe('the CSS holds only classes the app uses', () => {
  it('scans only src/', async () => {
    const compiler = await sources();
    // A missing root makes Tailwind scan the whole repository.
    expect(compiler.root).not.toBeNull();
    const scanned = compiler.root as { base: string; pattern: string };
    expect(path.resolve(scanned.base, scanned.pattern)).toBe(srcDir);
    for (const source of compiler.sources.filter(({ negated }) => !negated)) {
      expect(isInside(srcDir, path.resolve(source.base, source.pattern))).toBe(
        true,
      );
    }
  });

  it('skips the test files under src/ and no other file', async () => {
    const compiler = await sources();
    const skipped = new Set(
      compiler.sources
        .filter(({ negated }) => negated)
        .flatMap(({ base, pattern }) =>
          globSync(pattern, { cwd: base }).map((file) =>
            path.resolve(base, file),
          ),
        ),
    );
    const files = globSync('**/*.{ts,tsx}', { cwd: srcDir }).map((file) =>
      path.join(srcDir, file),
    );
    const isTestFile = (file: string) => /\.test\.tsx?$/.test(file);
    expect(files.some(isTestFile)).toBe(true);
    expect(files.filter((file) => !isTestFile(file)).length).toBeGreaterThan(0);
    // Both directions: a test file Tailwind scans adds sample classes, and a
    // source file it skips drops the classes the app uses.
    expect(
      files.filter((file) => isTestFile(file) !== skipped.has(file)),
    ).toEqual([]);
  });
});
