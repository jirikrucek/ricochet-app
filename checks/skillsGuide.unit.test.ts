import { describe, expect, it } from 'vitest';

import { findSkillsGuideProblems, type Skills } from './skillsGuide';

const skill = (...frontmatter: string[]) =>
  ['---', ...frontmatter, '---', ''].join('\n');

const vendored = '[owner/repo](https://github.com/owner/repo)';

const skills: Skills = {
  texts: new Map([
    ['health', `${skill('name: health')}Run the \`lens\` skill.`],
    ['lens', skill('name: lens')],
    ['retro', skill('name: retro', 'disable-model-invocation: true')],
    ['shadcn', skill('name: shadcn', 'user-invocable: false')],
    ['openspec', skill('name: openspec', 'metadata:', '  author: openspec')],
  ]),
  sources: new Map([
    ['lens', 'owner/repo'],
    ['shadcn', 'owner/repo'],
  ]),
  local: new Set(['health', 'retro']),
};

const rows = {
  health: '| Health | `/health` | runs `/lens` | human, agent | repo-local |',
  retro: '| Retro | `/retro` | a session is over | human | repo-local |',
  shadcn: `| UI | \`/shadcn\` | components | agent | ${vendored} |`,
  openspec: '| Spec | `/openspec` | specs | human, agent | OpenSpec |',
};

function problemsIn(changed: Partial<typeof rows> = {}, installed = skills) {
  const guide = [
    '| Task | Skill | Reach for it when | Started by | Origin |',
    '| ---- | ----- | ----------------- | ---------- | ------ |',
    ...Object.values({ ...rows, ...changed }).filter(Boolean),
  ].join('\n');
  return findSkillsGuideProblems(guide, installed).map(
    ({ line, problem }) => `${line ?? '-'}: ${problem}`,
  );
}

describe('findSkillsGuideProblems', () => {
  it('accepts a guide that covers every skill with the right values', () => {
    expect(problemsIn()).toEqual([]);
  });

  it('reports a skill with neither a row nor a mention', () => {
    expect(problemsIn({ openspec: '' })).toEqual([
      '-: /openspec has no row, and no row of a repo-local skill that runs it names it',
    ]);
  });

  it('counts a mention only in the row of a repo-local skill that runs the skill', () => {
    expect(
      problemsIn({
        health: '| Health | `/health` | checks | human, agent | repo-local |',
        // /retro is repo-local, but its SKILL.md doesn't name /lens.
        retro: '| Retro | `/retro` | not `/lens` | human | repo-local |',
      }),
    ).toEqual([
      '-: /lens has no row, and no row of a repo-local skill that runs it names it',
    ]);
  });

  it("doesn't count a mention in the row of a skill that isn't repo-local", () => {
    // The vendored /shadcn names /openspec in its SKILL.md and its row.
    const texts = new Map(skills.texts).set(
      'shadcn',
      `${skill('name: shadcn', 'user-invocable: false')}Run \`openspec\`.`,
    );
    expect(
      problemsIn(
        {
          shadcn: `| UI | \`/shadcn\` | runs \`/openspec\` | agent | ${vendored} |`,
          openspec: '',
        },
        { ...skills, texts },
      ),
    ).toEqual([
      '-: /openspec has no row, and no row of a repo-local skill that runs it names it',
    ]);
  });

  it('counts a skill that a repo-local SKILL.md names with its slash', () => {
    const texts = new Map(skills.texts).set(
      'health',
      `${skill('name: health')}Run \`/lens\`.`,
    );
    expect(problemsIn({}, { ...skills, texts })).toEqual([]);
  });

  it("reports a Started by that differs from the skill's settings", () => {
    expect(
      problemsIn({
        retro: '| Retro | `/retro` | over | human, agent | repo-local |',
        shadcn: `| UI | \`/shadcn\` | components | human, agent | ${vendored} |`,
      }),
    ).toEqual([
      '4: /retro: Started by is "human, agent", but its source says "human"',
      '5: /shadcn: Started by is "human, agent", but its source says "agent"',
    ]);
  });

  it("reports an Origin that differs from the skill's source", () => {
    expect(
      problemsIn({
        retro: `| Retro | \`/retro\` | over | human | ${vendored} |`,
        shadcn: '| UI | `/shadcn` | components | agent | repo-local |',
        openspec: '| Spec | `/openspec` | specs | human, agent | repo-local |',
      }),
    ).toEqual([
      `4: /retro: Origin is "${vendored}", but its source says "repo-local"`,
      `5: /shadcn: Origin is "repo-local", but its source says "${vendored}"`,
      '6: /openspec: Origin is "repo-local", but its source says "OpenSpec"',
    ]);
  });

  it("reports a table or a Skill cell it can't read", () => {
    expect(
      findSkillsGuideProblems(
        [
          '| Task | Skill |',
          '| ---- | ----- |',
          '',
          '| Task | Skill | Reach for it when | Started by | Origin |',
          '| ---- | ----- | ----------------- | ---------- | ------ |',
          '| Two | `/a` and `/b` | x | human | repo-local |',
        ].join('\n'),
        { texts: new Map(), sources: new Map(), local: new Set() },
      ),
    ).toEqual([
      {
        line: 1,
        problem:
          'a table needs the columns Task | Skill | Reach for it when | Started by | Origin',
      },
      { line: 6, problem: 'the Skill cell must be one `/name`' },
    ]);
  });
});
