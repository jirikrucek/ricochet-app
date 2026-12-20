import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  findSkillLinkProblems,
  readSkillLinks,
  type SkillLink,
} from './skillSymlinks';

const link = (name: string, target = `../../.agents/skills/${name}`) => ({
  name,
  symlink: true,
  target,
});

const problemsOf = (skills: string[], links: SkillLink[]) =>
  findSkillLinkProblems(new Set(skills), links).map(
    ({ name, problem }) => `${name}: ${problem}`,
  );

describe('findSkillLinkProblems', () => {
  it('accepts a symlink to its own skill for every skill', () => {
    expect(problemsOf(['a', 'b'], [link('a'), link('b')])).toEqual([]);
  });

  it('names a skill folder with no symlink', () => {
    expect(problemsOf(['a', 'b'], [link('a')])).toEqual([
      'b: has no .claude/skills/b symlink to ../../.agents/skills/b',
    ]);
  });

  it('names a symlink that dangles', () => {
    expect(problemsOf(['a'], [link('a', '../../.agents/skills/typo')])).toEqual(
      [
        '.claude/skills/a points at ../../.agents/skills/typo, not ../../.agents/skills/a',
      ].map((problem) => `a: ${problem}`),
    );
  });

  it("names a symlink to another skill's folder", () => {
    expect(
      problemsOf(['a', 'b'], [link('a', '../../.agents/skills/b'), link('b')]),
    ).toEqual([
      'a: .claude/skills/a points at ../../.agents/skills/b, not ../../.agents/skills/a',
    ]);
  });

  it('names a symlink with no skill folder', () => {
    expect(problemsOf(['a'], [link('a'), link('ghost')])).toEqual([
      'ghost: .claude/skills/ghost has no skill folder .agents/skills/ghost',
    ]);
  });

  it('names a skill whose entry is a file or folder, not a symlink', () => {
    expect(problemsOf(['a'], [{ name: 'a', symlink: false }])).toEqual([
      'a: .claude/skills/a is not a symlink to ../../.agents/skills/a',
    ]);
  });
});

describe('readSkillLinks', () => {
  let root: string;

  beforeAll(() => {
    root = mkdtempSync(path.join(tmpdir(), 'skill-symlinks-test-'));
    mkdirSync(path.join(root, '.claude/skills/real'), { recursive: true });
    writeFileSync(path.join(root, '.claude/skills/real/SKILL.md'), 'x\n');
    symlinkSync('../../.agents/skills/a', path.join(root, '.claude/skills/a'));
    writeFileSync(path.join(root, '.claude/skills/file'), 'x\n');
    writeFileSync(path.join(root, '.claude/settings.json'), '{}\n');
    execFileSync('git', ['-C', root, 'init', '-q']);
    execFileSync('git', ['-C', root, 'add', '.']);
  });

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it('reads each tracked entry under .claude/skills/ with its symlink target', () => {
    const links = readSkillLinks(root).sort((x, y) =>
      x.name.localeCompare(y.name),
    );
    expect(links).toEqual([
      { name: 'a', symlink: true, target: '../../.agents/skills/a' },
      { name: 'file', symlink: false, target: undefined },
      { name: 'real', symlink: false, target: undefined },
    ]);
  });
});
