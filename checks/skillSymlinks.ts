// The pure core of the skill symlink check, plus the git reader that feeds it:
// every skill folder in .agents/skills/ has a tracked symlink of the same name
// in .claude/skills/, which is how Claude Code finds it. checkHarness.ts runs
// it.

import { execFileSync } from 'node:child_process';

export const CLAUDE_SKILLS = '.claude/skills';

/** A tracked path under .claude/skills/, as git lists it. */
export type SkillLink = {
  /** The first path segment under .claude/skills/. */
  name: string;
  /** Whether git tracks the path as a symlink. */
  symlink: boolean;
  /** The symlink's target, as written; none for a path that isn't one. */
  target?: string;
};

export type SkillLinkProblem = { name: string; problem: string };

const expectedTarget = (name: string) => `../../.agents/skills/${name}`;

// A problem for each skill with no symlink, each symlink that doesn't point
// at its own skill's folder, and each entry with no skill folder.
export function findSkillLinkProblems(
  skills: ReadonlySet<string>,
  links: readonly SkillLink[],
): SkillLinkProblem[] {
  const linked = new Map(links.map((link) => [link.name, link]));
  const problems: SkillLinkProblem[] = [];
  for (const name of [...skills].sort()) {
    if (!linked.has(name)) {
      problems.push({
        name,
        problem: `has no ${CLAUDE_SKILLS}/${name} symlink to ${expectedTarget(name)}`,
      });
    }
  }
  for (const link of [...linked.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    const { name } = link;
    if (!skills.has(name)) {
      problems.push({
        name,
        problem: `${CLAUDE_SKILLS}/${name} has no skill folder .agents/skills/${name}`,
      });
    } else if (!link.symlink) {
      problems.push({
        name,
        problem: `${CLAUDE_SKILLS}/${name} is not a symlink to ${expectedTarget(name)}`,
      });
    } else if (link.target !== expectedTarget(name)) {
      problems.push({
        name,
        problem: `${CLAUDE_SKILLS}/${name} points at ${link.target}, not ${expectedTarget(name)}`,
      });
    }
  }
  return problems;
}

// What git tracks under .claude/skills/, one entry per name. A path deeper
// than the name, or a file, counts as not a symlink. The target is the
// symlink blob's text.
export function readSkillLinks(root: string): SkillLink[] {
  const git = (args: string[], input?: string) =>
    execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      input,
    });

  const entries = git(['ls-files', '-s', '-z', '--', `${CLAUDE_SKILLS}/`])
    .split('\0')
    .filter(Boolean)
    .map((entry) => {
      const [info, file] = entry.split('\t') as [string, string];
      const [mode, sha] = info.split(' ') as [string, string];
      const [name = ''] = file.slice(CLAUDE_SKILLS.length + 1).split('/');
      const direct = file === `${CLAUDE_SKILLS}/${name}`;
      return { name, symlink: direct && mode === '120000', sha };
    });

  const links = new Map<string, SkillLink>();
  for (const { name, symlink, sha } of entries) {
    const target = symlink
      ? git(['cat-file', 'blob', sha]).replace(/\n$/, '')
      : undefined;
    // One entry per name, a symlink only when it is the name's sole path.
    links.set(name, { name, symlink, target });
  }
  return [...links.values()];
}
