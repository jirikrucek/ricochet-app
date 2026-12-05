// The pure core of the skills guide check: docs/guides/skills-guide.md
// covers every installed skill, and its Started by and Origin columns match
// their sources. checkDocReferences.ts feeds it. `skills update` and
// `openspec update` change those sources without touching the guide.

import { parse } from 'yaml';

import { frontmatterOf, withoutCodeBlocks } from './docReferences.ts';

const HEADER = 'Task | Skill | Reach for it when | Started by | Origin';

export type Skills = {
  /** Each installed skill's name, with its SKILL.md text. */
  texts: ReadonlyMap<string, string>;
  /** Each vendored skill's name, with its `source` in skills-lock.json. */
  sources: ReadonlyMap<string, string>;
  /** The skills this repository writes, as `repoLocalSkills` finds them. */
  local: ReadonlySet<string>;
};

export type GuideProblem = {
  /** The line in the guide; none for a skill the guide leaves out. */
  line?: number;
  problem: string;
};

type Row = { line: number; cells: string[] };

const cellsOf = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());

// The rows of every table with the guide's columns, and a problem for each
// table with other columns, whose rows can't be read.
function readTables(guide: string) {
  const lines = withoutCodeBlocks(guide).split('\n');
  const rows: Row[] = [];
  const problems: GuideProblem[] = [];
  let header: string | undefined;
  lines.forEach((text, index) => {
    if (!text.trimStart().startsWith('|')) {
      header = undefined;
      return;
    }
    const cells = cellsOf(text);
    if (header === undefined) {
      header = cells.join(' | ');
      if (header !== HEADER) {
        problems.push({
          line: index + 1,
          problem: `a table needs the columns ${HEADER}`,
        });
      }
    } else if (
      header === HEADER &&
      !cells.every((cell) => /^:?-+:?$/.test(cell))
    ) {
      rows.push({ line: index + 1, cells });
    }
  });
  return { rows, problems };
}

// Who can start a skill: a human unless `user-invocable: false`, an agent
// unless `disable-model-invocation: true`.
function startedBy(name: string, skillText: string) {
  let frontmatter: Record<string, unknown>;
  try {
    frontmatter = parse(frontmatterOf(skillText)) ?? {};
  } catch (cause) {
    throw new Error(`.agents/skills/${name}/SKILL.md: invalid frontmatter`, {
      cause,
    });
  }
  return [
    frontmatter['user-invocable'] !== false && 'human',
    frontmatter['disable-model-invocation'] !== true && 'agent',
  ]
    .filter(Boolean)
    .join(', ');
}

function originOf(name: string, { sources, local }: Skills) {
  const source = sources.get(name);
  if (source) return `[${source}](https://github.com/${source})`;
  return local.has(name) ? 'repo-local' : 'OpenSpec';
}

/**
 * Where the skills guide differs from the installed skills. A skill is
 * covered by a row of its own, or by the row of a repo-local skill that runs
 * it: one whose SKILL.md names it and whose row names it as `/name`. A row
 * for a skill that isn't installed is findBrokenReferences' to report.
 */
export function findSkillsGuideProblems(
  guide: string,
  skills: Skills,
): GuideProblem[] {
  const { rows, problems } = readTables(guide);
  const covered = new Set<string>();

  for (const { line, cells } of rows) {
    const [, skillCell, , started, origin] = cells;
    const name = skillCell?.match(/^`\/([a-z0-9-]+)`$/)?.[1];
    if (!name) {
      problems.push({ line, problem: 'the Skill cell must be one `/name`' });
      continue;
    }
    const text = skills.texts.get(name);
    if (text === undefined) continue;
    covered.add(name);

    for (const [column, actual, expected] of [
      ['Started by', started, startedBy(name, text)],
      ['Origin', origin, originOf(name, skills)],
    ]) {
      if (actual !== expected) {
        problems.push({
          line,
          problem: `/${name}: ${column} is "${actual ?? ''}", but its source says "${expected}"`,
        });
      }
    }

    if (!skills.local.has(name)) continue;
    for (const [, mentioned] of cells.join(' ').matchAll(/`\/([a-z0-9-]+)`/g)) {
      if (new RegExp(`\`/?${mentioned}\``).test(text)) covered.add(mentioned);
    }
  }

  for (const name of skills.texts.keys()) {
    if (!covered.has(name)) {
      problems.push({
        problem: `/${name} has no row, and no row of a repo-local skill that runs it names it`,
      });
    }
  }

  return problems;
}
