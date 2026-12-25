// The cases of the review lens eval (docs/guides/evals-guide.md): each one a
// diff from this repository's history, with the finding a lens is expected to
// report on it, or none for a clean diff.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { type Expected, SEVERITIES } from './grader.ts';

/** The folder of the case files, from the repository root. */
export const CASES_DIR = 'evals/cases';

export type Case = {
  /** The case file's name without `.json`. */
  id: string;
  /** What the diff does and, for a planted case, what its defect is. */
  description: string;
  /** The commit the diff starts from, as a full SHA. */
  base: string;
  /** The commit the diff ends on, as a full SHA. */
  head: string;
  /** The text of `<id>.patch`, which plants the defect on `head`. */
  plant?: string;
  /** The finding expected of a planted case. A clean case has none. */
  expected?: Expected;
};

const ID = /^[a-z0-9][a-z0-9-]*$/;
const SHA = /^[0-9a-f]{40}$/;

const isLine = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) > 0;

function parseExpected(id: string, value: unknown): Expected {
  const fail = (problem: string) =>
    new Error(`Case ${id}: its "expected" ${problem}.`);
  if (typeof value !== 'object' || value === null) {
    throw fail('is not an object');
  }
  const { file, lines, keywords, severity } = value as Record<string, unknown>;
  if (typeof file !== 'string' || file === '') {
    throw fail('needs a "file"');
  }
  if (
    !Array.isArray(lines) ||
    lines.length !== 2 ||
    !lines.every(isLine) ||
    lines[0] > lines[1]
  ) {
    throw fail('needs "lines" as [first, last]');
  }
  if (
    !Array.isArray(keywords) ||
    keywords.length === 0 ||
    !keywords.every(
      (keyword) =>
        typeof keyword === 'string' &&
        keyword !== '' &&
        keyword === keyword.toLowerCase(),
    )
  ) {
    throw fail('needs "keywords", each in lowercase');
  }
  if (!SEVERITIES.includes(severity as Expected['severity'])) {
    throw fail(`needs a "severity" of ${SEVERITIES.join(', ')}`);
  }
  return {
    file,
    lines: [lines[0], lines[1]],
    keywords: keywords as string[],
    severity: severity as Expected['severity'],
  };
}

/**
 * Reads one case from its file's text and the text of the patch beside it.
 * Throws on a case a run could not use or grade, naming what is wrong.
 */
export function parseCase(id: string, json: string, plant?: string): Case {
  if (!ID.test(id)) {
    throw new Error(
      `Case ${id}: name a case file in lowercase letters, digits and "-".`,
    );
  }
  const { description, base, head, expected } = JSON.parse(json) as Record<
    string,
    unknown
  >;
  if (typeof description !== 'string' || description === '') {
    throw new Error(`Case ${id}: it needs a "description".`);
  }
  if (typeof base !== 'string' || !SHA.test(base)) {
    throw new Error(`Case ${id}: its "base" is not a full commit SHA.`);
  }
  if (typeof head !== 'string' || !SHA.test(head)) {
    throw new Error(`Case ${id}: its "head" is not a full commit SHA.`);
  }
  if (plant !== undefined && expected === undefined) {
    throw new Error(
      `Case ${id}: it plants a defect with ${id}.patch, so it needs an "expected" finding.`,
    );
  }
  return {
    id,
    description,
    base,
    head,
    ...(plant === undefined ? {} : { plant }),
    ...(expected === undefined
      ? {}
      : { expected: parseExpected(id, expected) }),
  };
}

/** Every case in a folder of case files, ordered by id. */
export function loadCases(dir: string): Case[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const id = name.slice(0, -'.json'.length);
      const patch = path.join(dir, `${id}.patch`);
      return parseCase(
        id,
        readFileSync(path.join(dir, name), 'utf8'),
        existsSync(patch) ? readFileSync(patch, 'utf8') : undefined,
      );
    });
}
