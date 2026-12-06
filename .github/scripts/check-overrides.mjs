// Reports which entries of package.json's "overrides" are still needed, as
// Markdown for the step summary, and with --fix removes the ones that are not.
// The update-dependencies workflow runs it after the update.
//
// An override replaces the range a dependent declares for a package. It is
// still needed while some dependent's own range admits a version the override
// range does not: removing it would let npm pick that version. Per override,
// `npm explain <package> --json` lists the dependents with the range they
// declare (rawSpec) and whether it was overridden, and this classifies it:
//
//   unused     no dependency range in the tree is overridden by it
//   redundant  every overridden range lies inside the override's range
//   needed     some overridden range reaches outside the override's range
//
// An unused or redundant override is removed from package.json by --fix, which
// leaves package-lock.json to the caller: run `npm install` after it. A nested
// override ({"a": {"b": "1"}}) applies to the dependents named a.
//
// It reads the installed tree, so run it on one that matches package.json
// (after `npm install`), from the folder of package.json.
//
// Usage: node check-overrides.mjs [--fix] [package.json]

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import semver from 'semver';

const args = process.argv.slice(2);
const fix = args.includes('--fix');
const unknown = args.find((arg) => arg.startsWith('--') && arg !== '--fix');
if (unknown) throw new Error(`Unknown option ${unknown}`);
const packagePath = args.find((arg) => !arg.startsWith('--')) ?? 'package.json';
const packageJson = JSON.parse(readFileSync(packagePath, 'utf8'));
// What the lockfile resolves, installed on this platform or not: npm explain
// only sees what is installed here, and an optional dependency of another
// platform is not.
const locked = new Set(
  Object.keys(
    JSON.parse(
      readFileSync(join(dirname(packagePath), 'package-lock.json'), 'utf8'),
    ).packages,
  ).map((location) => location.split('node_modules/').at(-1)),
);

// Flattens the overrides into {path, key, name, parent, spec}, path being the
// keys that lead to the spec in package.json's "overrides". A key may carry a
// range ("name@range"), and a "." key holds the spec of a package that also
// has nested overrides.
function flatten(overrides, parent = null, parentPath = []) {
  return Object.entries(overrides).flatMap(([key, value]) => {
    if (key === '.') return [];
    // Drops a "@range" suffix, but not the "@" that opens a scope.
    const name = key.replace(/(?<=.)@.*$/, '');
    const path = [...parentPath, key];
    if (typeof value === 'string')
      return [{ path, key, name, parent, spec: value }];
    const own = value['.']
      ? [{ path: [...path, '.'], key, name, parent, spec: value['.'] }]
      : [];
    return [...own, ...flatten(value, name, path)];
  });
}

// "$name" stands for the range package.json itself declares for that name.
function resolveSpec(spec) {
  if (!spec.startsWith('$')) return spec;
  const name = spec.slice(1);
  return (
    ['dependencies', 'devDependencies', 'optionalDependencies']
      .map((field) => packageJson[field]?.[name])
      .find(Boolean) ?? spec
  );
}

// Every dependent edge to `name`, at any depth: null when it isn't installed.
function explain(name) {
  let output;
  try {
    output = execFileSync('npm', ['explain', '--json', '--', name], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    // npm exits 1 with {"error":{"summary":"No dependencies found ..."}}.
    let summary = '';
    try {
      summary = JSON.parse(error.stdout).error.summary;
    } catch {
      // not npm's JSON error: fall through and fail
    }
    if (summary.startsWith('No dependencies found')) return null;
    throw error;
  }
  const edges = [];
  const visit = (dependents) => {
    for (const edge of dependents ?? []) {
      edges.push(edge);
      visit(edge.from.dependents);
    }
  };
  for (const found of JSON.parse(output)) visit(found.dependents);
  return edges.filter((edge) => edge.name === name);
}

function isSubrange(inside, outside) {
  try {
    return semver.subset(inside, outside);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return false; // not a semver range (a URL, a tag): keep the override
  }
}

function classify({ name, parent, spec }) {
  const range = resolveSpec(spec);
  const edges = explain(name);
  if (edges === null && locked.has(name))
    return {
      range,
      verdict: 'needed',
      why: 'Not installed here, but package-lock.json holds it: kept.',
    };
  const overridden = (edges ?? []).filter(
    (edge) => edge.overridden && (parent === null || edge.from.name === parent),
  );
  if (overridden.length === 0)
    return {
      range,
      verdict: 'unused',
      why: 'No dependency range is overridden.',
    };
  const reaching = overridden.filter(
    (edge) => !isSubrange(edge.rawSpec, range),
  );
  if (reaching.length === 0)
    return {
      range,
      verdict: 'redundant',
      why: 'Every dependent already declares a range inside it.',
    };
  const wider = [
    ...new Set(
      reaching.map(
        (edge) => `${cell(edge.from.name)} \`${cell(edge.rawSpec)}\``,
      ),
    ),
  ].join(', ');
  return {
    range,
    verdict: 'needed',
    why: `Overrides a wider range: ${wider}.`,
  };
}

// Package names and ranges come from other packages' package.json files: keep
// them from breaking out of their code span or the table row.
function cell(text) {
  return String(text)
    .replace(/[`\r\n]/g, ' ')
    .replace(/\|/g, '\\|');
}

// Deletes the spec at `path`, then each object it leaves empty.
function remove(path) {
  const parents = [packageJson.overrides];
  for (const key of path.slice(0, -1)) parents.push(parents.at(-1)[key]);
  delete parents.at(-1)[path.at(-1)];
  for (let depth = path.length - 1; depth > 0; depth--) {
    if (Object.keys(parents[depth]).length > 0) return;
    delete parents[depth - 1][path[depth - 1]];
  }
  if (Object.keys(packageJson.overrides).length === 0)
    delete packageJson.overrides;
}

const rows = flatten(packageJson.overrides ?? {}).map((override) => ({
  ...override,
  label: override.parent
    ? `${override.parent} > ${override.key}`
    : override.key,
  ...classify(override),
}));
const removable = rows.filter(({ verdict }) => verdict !== 'needed');

if (fix && removable.length > 0) {
  for (const { path } of removable) remove(path);
  writeFileSync(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`);
}

console.log('### Overrides');
console.log();
if (rows.length === 0) {
  console.log('package.json has no overrides.');
} else {
  const names = removable.map(({ label }) => `\`${label}\``).join(', ');
  const outcome = fix ? 'removed' : 'can be removed';
  console.log(
    removable.length === 0
      ? 'Every override is still needed.'
      : `${removable.length} of ${rows.length} ${outcome}: ${names}.`,
  );
  console.log();
  console.log('| Override | Range | Verdict | Why |');
  console.log('| --- | --- | --- | --- |');
  for (const { label, range, verdict, why } of rows)
    console.log(
      `| \`${cell(label)}\` | \`${cell(range)}\` | ${verdict} | ${why} |`,
    );
}
