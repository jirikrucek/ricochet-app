// The pure core of the dependency license check: every package in a lockfile
// declares a license that may be combined with this repository's AGPL-3.0, or
// is listed in REVIEWED (docs/guides/dependencies-guide.md#licenses).
// checkLicenses.ts feeds it.

/** SPDX ids of the licenses a dependency may declare. */
const COMPATIBLE: ReadonlySet<string> = new Set([
  // Permissive.
  '0BSD',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'MIT',
  'MIT-0',
  // Public domain dedications.
  'CC0-1.0',
  'Unlicense',
  // Copyleft that allows combination with AGPL-3.0. MPL-2.0 does so unless a
  // file says "Incompatible With Secondary Licenses", which no lockfile shows.
  'AGPL-3.0-only',
  'AGPL-3.0-or-later',
  'GPL-2.0-or-later',
  'GPL-3.0-only',
  'GPL-3.0-or-later',
  'LGPL-2.1-only',
  'LGPL-2.1-or-later',
  'LGPL-3.0-only',
  'LGPL-3.0-or-later',
  'MPL-2.0',
  // Content that isn't code: data (caniuse-lite) and fonts (Inter).
  'CC-BY-4.0',
  'OFL-1.1',
]);

/**
 * Packages a human read and accepted although their lockfile entry declares no
 * compatible license, as `name@version`, each with what was found. A new
 * version needs a new review.
 */
export const REVIEWED: Readonly<Record<string, string>> = {
  '@google/design.md@0.5.0':
    'Apache-2.0 in its LICENSE file; its package.json declares none',
  'format@0.2.2':
    'MIT in its Readme.md; its package.json uses the old `licenses` field',
  'sentry@0.50.0':
    'FSL-1.1-Apache-2.0 in its LICENSE.md, Apache-2.0 two years after release; @sentry/vite-plugin uploads source maps with it at build time, and it never ships in the app. The owner accepted it in #567',
};

/**
 * Whether an SPDX expression can be satisfied with compatible licenses only:
 * one side of an `OR`, both sides of an `AND`, which binds tighter. Anything
 * else, such as `WITH` or `SEE LICENSE IN <file>`, is not compatible.
 */
export function isCompatible(expression: string): boolean {
  const tokens = expression.match(/[()]|[^\s()]+/g) ?? [];
  let next = 0;
  let valid = true;

  const term = (): boolean => {
    const token = tokens[next++];
    if (token !== '(') return token !== undefined && COMPATIBLE.has(token);
    const result = either();
    if (tokens[next++] !== ')') valid = false;
    return result;
  };
  const both = (): boolean => {
    let result = term();
    while (tokens[next] === 'AND') {
      next++;
      // The term is read even when the result is already false.
      result = term() && result;
    }
    return result;
  };
  const either = (): boolean => {
    let result = both();
    while (tokens[next] === 'OR') {
      next++;
      result = both() || result;
    }
    return result;
  };

  const result = either();
  return result && valid && next === tokens.length;
}

/** The part of a package-lock.json the check reads. */
export type Lockfile = {
  packages?: Record<
    string,
    { name?: string; version?: string; license?: unknown }
  >;
};

/**
 * One line per problem in the lockfiles, keyed by their path: a package whose
 * license isn't compatible and isn't reviewed, and a reviewed entry that no
 * longer accepts anything. Throws on a lockfile that lists no package, so an
 * unreadable format can't pass by naming nothing.
 */
export function licenseProblems(
  lockfiles: Readonly<Record<string, Lockfile>>,
  reviewed: Readonly<Record<string, string>> = REVIEWED,
): string[] {
  const problems: string[] = [];
  const used = new Set<string>();

  for (const [file, { packages = {} }] of Object.entries(lockfiles)) {
    // The entry with the empty key is the project itself.
    const dependencies = Object.entries(packages).filter(([key]) => key !== '');
    if (dependencies.length === 0) {
      throw new Error(`${file} lists no package under "packages"`);
    }
    for (const [key, entry] of dependencies) {
      const { license, version } = entry;
      if (typeof license === 'string' && isCompatible(license)) continue;
      // An aliased package carries its real name; others are named by path.
      const name = entry.name ?? key.split('node_modules/').at(-1);
      const id = `${name}@${version}`;
      if (Object.hasOwn(reviewed, id)) {
        used.add(id);
        continue;
      }
      problems.push(
        `${file}: ${id} declares ${typeof license === 'string' ? license : 'no license'}`,
      );
    }
  }

  return [
    ...problems,
    ...Object.keys(reviewed)
      .filter((id) => !used.has(id))
      .map((id) => `${id} is reviewed but no lockfile needs it: remove it`),
  ];
}
