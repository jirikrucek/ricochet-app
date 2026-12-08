import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { findChangedVendoredSkills, type LockedSkill } from './vendoredSkills';

const adr = 'architectural-decision-records';
const project = path.resolve(import.meta.dirname, '..');
const example: LockedSkill = {
  source: 'owner/repo',
  sourceType: 'github',
  computedHash:
    'f65b62b6580a4d9474d8baa1ed998e86a49c731ed399a52cc3c99364511414a5',
};
let checkout: string;

function install(file: string, text: string | Buffer) {
  const destination = path.join(checkout, '.agents', 'skills', file);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, text);
}

beforeEach(() => {
  checkout = mkdtempSync(path.join(tmpdir(), 'vendored-skills-test-'));
});

afterEach(() => {
  rmSync(checkout, { recursive: true, force: true });
});

describe('findChangedVendoredSkills', () => {
  const exampleLock = new Map([['example', example]]);

  beforeEach(() => {
    install('example/SKILL.md', '---\r\nname: example\r\n---\r\n');
    install('example/references/é.md', 'café\r\n');
    install('example/assets/data.bin', Buffer.from([0, 13, 10]));
    install('example/metadata.json', '{}');
    install('example/__pycache__/ignored', 'cache');
  });

  it('accepts a matching hash with nested files, binary data and CRLF', () => {
    expect(findChangedVendoredSkills(checkout, exampleLock)).toEqual([]);
  });

  it('names a changed skill', () => {
    install('example/SKILL.md', '---\nname: example\n---\nchanged\n');

    expect(findChangedVendoredSkills(checkout, exampleLock)).toEqual([
      'example',
    ]);
  });

  it('names a locked skill whose folder is missing', () => {
    const locked = new Map([...exampleLock, ['missing-skill', example]]);

    expect(findChangedVendoredSkills(checkout, locked)).toEqual([
      'missing-skill',
    ]);
  });

  it('allows the two ADR overrides and checks the other files', () => {
    const directory = path.join('.agents', 'skills', adr);
    const fixtures = path.join('checks', 'fixtures', 'adr-skill');
    cpSync(path.join(project, directory), path.join(checkout, directory), {
      recursive: true,
    });
    cpSync(path.join(project, fixtures), path.join(checkout, fixtures), {
      recursive: true,
    });
    const { skills } = JSON.parse(
      readFileSync(path.join(project, 'skills-lock.json'), 'utf8'),
    ) as { skills: Record<string, LockedSkill> };
    const adrLock = new Map([[adr, skills[adr]]]);
    install(`${adr}/preferences.md`, 'Local preferences');
    install(`${adr}/templates/custom.md`, 'Local template');

    expect(findChangedVendoredSkills(checkout, adrLock)).toEqual([]);

    const protectedFile = path.join(directory, 'templates', 'madr-full.md');
    install(`${adr}/templates/madr-full.md`, 'Changed upstream template');

    expect(findChangedVendoredSkills(checkout, adrLock)).toEqual([adr]);

    copyFileSync(
      path.join(project, protectedFile),
      path.join(checkout, protectedFile),
    );
    writeFileSync(
      path.join(checkout, fixtures, 'preferences.txt'),
      'Different revision',
    );

    expect(findChangedVendoredSkills(checkout, adrLock)).toEqual([adr]);
  });
});
