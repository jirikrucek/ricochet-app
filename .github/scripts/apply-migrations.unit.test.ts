import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = join(import.meta.dirname, 'apply-migrations.mjs');
const url = 'postgresql://postgres.fictional:pa55word@db.example.com:5432/x';

const first = '20260101000000_create_courts';
const second = '20260102000000_add_court_names';
const third = '20260103000000_require_court_names';
const sql: Record<string, string> = {
  [first]:
    '-- Courts to play on.\ncreate table courts (id int);\n\ngrant select on courts to anon;\n',
  [second]: 'alter table courts add column name text;\n',
  [third]: 'alter table courts alter column name set not null;\n',
};

type Entry = { version: string; name: string; statements: string[] };

// What the CLI prints when a row breaks a constraint, with the row's values.
const failure =
  'ERROR: null value in column "name" violates not-null constraint (SQLSTATE 23502)\nFailing row contains (7, Fictional Court, null).';

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'apply-migrations-'));
  mkdirSync(join(directory, 'supabase/migrations'), { recursive: true });
  mkdirSync(join(directory, 'bin'));

  // A stand-in for the CLI, with the database's history in history.json. A
  // push applies the files the history lacks, up to the one fail.json names.
  writeFileSync(
    join(directory, 'bin/supabase'),
    `#!${process.execPath}
const { existsSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const args = process.argv.slice(2);
if (!args.includes('--remote=${url}')) process.exit(64);
if (existsSync('unreachable')) {
  console.error('failed to connect to ${url}');
  process.exit(1);
}
const history = JSON.parse(readFileSync('history.json', 'utf8'));
if (args[1] === 'query') {
  console.log(JSON.stringify(existsSync('agent') ? { boundary: 'b', rows: history } : history));
  process.exit(0);
}
if (args[1] !== 'push' || !args.includes('--yes')) process.exit(64);
writeFileSync('pushed', '');
if (existsSync('drops')) writeFileSync('unreachable', '');
const failing = existsSync('fail.json') ? JSON.parse(readFileSync('fail.json', 'utf8')) : null;
for (const file of readdirSync('supabase/migrations').sort()) {
  const [version] = file.split('_');
  if (history.some((entry) => entry.version === version)) continue;
  if (failing && file.startsWith(failing.name)) {
    console.log(JSON.stringify({ error: { message: failing.message } }));
    process.exit(1);
  }
  history.push({ version, name: file.slice(15, -4), statements: [] });
  writeFileSync('history.json', JSON.stringify(history));
}
`,
    { mode: 0o755 },
  );
});

afterEach(() => rmSync(directory, { recursive: true, force: true }));

function writeFiles(...names: string[]) {
  for (const name of names) writeFile(name, sql[name]!);
}

function writeFile(name: string, content: string) {
  writeFileSync(join(directory, 'supabase/migrations', `${name}.sql`), content);
}

// The history entry of an applied migration, with its statements split as the
// CLI splits them: no semicolon, comments kept with the statement they precede.
function applied(name: string, content = sql[name]!): Entry {
  return {
    version: name.slice(0, 14),
    name: name.slice(15),
    statements: content
      .split(';')
      .map((statement) => statement.trim())
      .filter(Boolean),
  };
}

function run(history: Entry[], ...flags: string[]) {
  writeFileSync(join(directory, 'history.json'), JSON.stringify(history));
  const result = spawnSync(process.execPath, [script, ...flags], {
    cwd: directory,
    encoding: 'utf8',
    env: {
      PATH: [join(directory, 'bin'), process.env.PATH].join(delimiter),
      MIGRATIONS_DB_URL: url,
    },
  });
  const versions = (
    JSON.parse(readFileSync(join(directory, 'history.json'), 'utf8')) as Entry[]
  ).map(({ version }) => version);
  return {
    status: result.status,
    output: result.stdout + result.stderr,
    pushed: existsSync(join(directory, 'pushed')),
    versions,
  };
}

describe('apply-migrations', () => {
  it('applies only the migrations the database lacks, and names them', () => {
    writeFiles(first, second, third);

    const result = run([applied(first)], '--refuse-edited');

    expect(result.status).toBe(0);
    expect(result.output).toContain(`Applied: ${second}, ${third}`);
    expect(result.versions).toEqual([
      '20260101000000',
      '20260102000000',
      '20260103000000',
    ]);
  });

  it('passes without a push when the database has every migration', () => {
    writeFiles(first, second);

    const result = run([applied(first), applied(second)], '--refuse-edited');

    expect(result.status).toBe(0);
    expect(result.output).toContain('No new migration');
    expect(result.pushed).toBe(false);
  });

  it('reads the history in the shape the CLI prints for an AI agent', () => {
    writeFileSync(join(directory, 'agent'), '');
    writeFiles(first);

    const result = run([applied(first)]);

    expect(result.status).toBe(0);
    expect(result.pushed).toBe(false);
  });

  it('stops without a push when the database has a migration the files lack', () => {
    writeFiles(first, third);

    const result = run([applied(first), applied(second)]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(second);
    expect(result.output).toContain('repairing-preview');
    expect(result.pushed).toBe(false);
  });

  it('stops without a push when an applied migration was edited', () => {
    writeFiles(first, second);
    writeFile(first, sql[first]!.replace('id int', 'id bigint'));

    const result = run([applied(first)], '--refuse-edited');

    expect(result.status).toBe(1);
    expect(result.output).toContain(`edited after they were applied: ${first}`);
    expect(result.pushed).toBe(false);
  });

  it('warns about an edited migration without --refuse-edited, and applies the new ones', () => {
    writeFiles(first, second);
    writeFile(first, sql[first]!.replace('id int', 'id bigint'));

    const result = run([applied(first)]);

    expect(result.status).toBe(0);
    expect(result.output).toMatch(new RegExp(`^::warning .*${first}`, 'm'));
    expect(result.output).toContain(`Applied: ${second}`);
  });

  it('does not count a reworded comment as an edit', () => {
    writeFiles(first);
    writeFile(first, sql[first]!.replace('Courts to play on', 'All courts'));

    const result = run([applied(first)]);

    expect(result.status).toBe(0);
    expect(result.output).not.toContain('::warning');
  });

  it.each([
    ['a space in a string', "select 'Court 1'", "select 'Court1'"],
    ['a semicolon in a string', "select 'a;b'", "select 'ab'"],
    ['text after -- in a string', "select 'a--b'", "select 'a--c'"],
    ['text after an escaped quote', "select E'\\'--b'", "select E'\\'--c'"],
    ['a space in a quoted name', 'select "a b"', 'select "ab"'],
    ['a function body', 'do $x$ a--b\n$x$', 'do $x$ a--c\n$x$'],
    ['text after -- in a block comment', '/* -- */ a', '/* -- */ b'],
    ['a space between words', 'select a b', 'select ab'],
  ])('counts a change to %s as an edit', (_, before, after) => {
    writeFile(first, `${before};\n`);
    const history = [{ ...applied(first), statements: [before] }];

    expect(run(history, '--refuse-edited').status).toBe(0);

    writeFile(first, `${after};\n`);
    expect(run(history, '--refuse-edited').status).toBe(1);
  });

  it('stops without a push when a new migration is older than an applied one', () => {
    writeFiles(first, second, third);

    const result = run([applied(first), applied(third)]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(second);
    expect(result.output).toContain('newer timestamp');
    expect(result.pushed).toBe(false);
  });

  it('logs the name and the error code of a failed migration, and no row value', () => {
    writeFiles(first, second, third);
    writeFileSync(
      join(directory, 'fail.json'),
      JSON.stringify({ name: third, message: failure }),
    );

    const result = run([applied(first)]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(`Applied: ${second}`);
    expect(result.output).toContain(`Stopped at ${third}`);
    expect(result.output).toContain('Postgres error 23502');
    expect(result.output).not.toContain('Fictional Court');
    expect(result.output).not.toContain('Failing row');
  });

  it('suggests a paused project when it cannot connect, and hides the connection string', () => {
    writeFileSync(join(directory, 'unreachable'), '');
    writeFiles(first);

    const result = run([]);

    expect(result.status).toBe(1);
    expect(result.output).toContain('paused');
    expect(result.output).not.toContain('pa55word');
    expect(result.output).not.toContain('db.example.com');
  });

  it('says how the push ended when the database cannot be read afterwards', () => {
    writeFileSync(join(directory, 'drops'), '');
    writeFiles(first, second);

    const result = run([applied(first)]);

    expect(result.status).toBe(1);
    expect(result.output).toContain('The CLI reported success');
    expect(result.output).toContain('paused');
    expect(result.output).not.toContain('pa55word');
    expect(result.output).not.toContain('db.example.com');
    expect(result.output).toContain('what was applied is unknown');
  });

  it('names the push error when the database cannot be read afterwards', () => {
    writeFileSync(join(directory, 'drops'), '');
    writeFiles(first, second);
    writeFileSync(
      join(directory, 'fail.json'),
      JSON.stringify({ name: second, message: failure }),
    );

    const result = run([applied(first)]);

    expect(result.status).toBe(1);
    expect(result.output).toContain('failed (Postgres error 23502)');
    expect(result.output).not.toContain('Fictional Court');
  });

  it('hides the connection string when the CLI is missing', () => {
    rmSync(join(directory, 'bin/supabase'));
    writeFiles(first);

    const result = spawnSync(process.execPath, [script], {
      cwd: directory,
      encoding: 'utf8',
      env: { PATH: join(directory, 'bin'), MIGRATIONS_DB_URL: url },
    });

    expect(result.status).toBe(1);
    expect(result.stdout).toContain('Could not run the Supabase CLI (ENOENT)');
    expect(result.stdout + result.stderr).not.toContain('pa55word');
  });
});
