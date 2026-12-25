// The pure core of the migrations check: whether a branch's migrations can be
// released after main's (Security Standard, "Releasing a migration").
// checkMigrations.ts feeds it the files of supabase/migrations/.

import {
  comparableSql,
  MIGRATION_FILE,
} from '../.github/scripts/migration-files.ts';

export type Migration = { file: string; sql: string };

export type Snapshots = {
  /** The migrations at the merge base of the branch and main. */
  base: Migration[];
  /** The migrations the branch has. */
  branch: Migration[];
  /** The migrations main has now. */
  main: Migration[];
};

export type Finding = { file: string; problem: string };

export type Report = {
  /** The timestamp of main's newest migration, '' when main has none. */
  newest: string;
  /** Migrations the branch adds that Production would refuse. */
  failures: Finding[];
  /** Migrations on main that the branch changes. */
  warnings: Finding[];
};

const versionOf = (file: string) => MIGRATION_FILE.exec(file)?.[1];

const sameSql = (one: Migration, other: Migration) =>
  comparableSql(one.sql) === comparableSql(other.sql);

export function checkMigrations({ base, branch, main }: Snapshots): Report {
  const newest =
    main
      .map(({ file }) => versionOf(file) ?? '')
      .sort()
      .at(-1) ?? '';
  const failures: Finding[] = [];
  const warnings: Finding[] = [];
  const inBase = new Set(base.map(({ file }) => file));
  const added = new Map(
    branch
      .filter(({ file }) => !inBase.has(file))
      .map((migration) => [migration.file, migration]),
  );

  for (const before of base) {
    const after = branch.find(({ file }) => file === before.file);
    if (after) {
      if (!sameSql(before, after)) {
        warnings.push({ file: before.file, problem: 'its SQL was edited' });
      }
      continue;
    }
    // A new file with the same timestamp is this migration under another name:
    // Supabase records a migration by its timestamp.
    const version = versionOf(before.file);
    const renamed = [...added.values()].find(
      ({ file }) => version !== undefined && versionOf(file) === version,
    );
    if (!renamed) {
      warnings.push({
        file: before.file,
        problem: 'it was deleted, or given another timestamp',
      });
      continue;
    }
    added.delete(renamed.file);
    warnings.push({
      file: before.file,
      problem: sameSql(before, renamed)
        ? `it was renamed to ${renamed.file}`
        : `it was renamed to ${renamed.file} and its SQL was edited`,
    });
  }

  for (const migration of added.values()) {
    const { file } = migration;
    // Main can have it already, when the branch was merged or shares a commit.
    const onMain = main.find((other) => other.file === file);
    if (onMain) {
      if (!sameSql(onMain, migration)) {
        warnings.push({
          file,
          problem: 'its SQL differs from the one on main',
        });
      }
      continue;
    }
    const version = versionOf(file);
    if (version === undefined) {
      failures.push({
        file,
        problem: 'it is not named <14-digit timestamp>_<name>.sql',
      });
    } else if (version <= newest) {
      failures.push({
        file,
        problem: `its timestamp is not newer than ${newest}`,
      });
    }
  }

  return { newest, failures, warnings };
}
