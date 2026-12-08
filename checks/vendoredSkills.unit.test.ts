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

import {
  findChangedVendoredSkills,
  findRestoredAdrFiles,
} from './vendoredSkills';

const adr = 'architectural-decision-records';
const project = path.resolve(import.meta.dirname, '..');
const adrDirectory = path.join('.agents', 'skills', adr);
const adrFixtures = path.join('checks', 'fixtures', 'adr-skill');
const example =
  'f65b62b6580a4d9474d8baa1ed998e86a49c731ed399a52cc3c99364511414a5';
let checkout: string;

function install(file: string, text: string | Buffer) {
  const destination = path.join(checkout, '.agents', 'skills', file);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, text);
}

// The real ADR skill, its pristine copies and its lock entry, with both
// allowed files customized.
function installAdrSkill() {
  for (const directory of [adrDirectory, adrFixtures]) {
    cpSync(path.join(project, directory), path.join(checkout, directory), {
      recursive: true,
    });
  }
  install(`${adr}/preferences.md`, 'Local preferences');
  install(`${adr}/templates/custom.md`, 'Local template');
  const { skills } = JSON.parse(
    readFileSync(path.join(project, 'skills-lock.json'), 'utf8'),
  ) as { skills: Record<string, { computedHash: string }> };
  return new Map([[adr, skills[adr].computedHash]]);
}

function restoreUpstream(file: string, pristine: string) {
  install(
    `${adr}/${file}`,
    readFileSync(path.join(checkout, adrFixtures, pristine)),
  );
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
    const adrLock = installAdrSkill();

    expect(findChangedVendoredSkills(checkout, adrLock)).toEqual([]);

    const protectedFile = path.join(adrDirectory, 'templates', 'madr-full.md');
    install(`${adr}/templates/madr-full.md`, 'Changed upstream template');

    expect(findChangedVendoredSkills(checkout, adrLock)).toEqual([adr]);

    copyFileSync(
      path.join(project, protectedFile),
      path.join(checkout, protectedFile),
    );
    writeFileSync(
      path.join(checkout, adrFixtures, 'preferences.txt'),
      'Different revision',
    );

    expect(findChangedVendoredSkills(checkout, adrLock)).toEqual([adr]);
  });

  // An update installs the upstream files and records their hash, so the
  // folder matches the lock even though a pristine copy is out of date.
  it('names the ADR skill when a pristine copy is stale', () => {
    const adrLock = installAdrSkill();
    restoreUpstream('preferences.md', 'preferences.txt');
    restoreUpstream('templates/custom.md', 'custom-template.txt');
    writeFileSync(
      path.join(checkout, adrFixtures, 'preferences.txt'),
      'Older revision',
    );

    expect(findChangedVendoredSkills(checkout, adrLock)).toEqual([adr]);
  });
});

describe('findRestoredAdrFiles', () => {
  const file = (name: string) => `.agents/skills/${adr}/${name}`;

  it('accepts two customized files', () => {
    const adrLock = installAdrSkill();

    expect(findRestoredAdrFiles(checkout, adrLock)).toEqual([]);
  });

  it.each([
    ['preferences.md', 'preferences.txt'],
    ['templates/custom.md', 'custom-template.txt'],
  ])('names %s when it matches its upstream copy', (name, pristine) => {
    const adrLock = installAdrSkill();
    restoreUpstream(name, pristine);

    expect(findRestoredAdrFiles(checkout, adrLock)).toEqual([file(name)]);
  });

  it('names an upstream copy checked out with CRLF line endings', () => {
    const adrLock = installAdrSkill();
    const upstream = readFileSync(
      path.join(checkout, adrFixtures, 'preferences.txt'),
      'utf8',
    );
    install(`${adr}/preferences.md`, upstream.replaceAll('\n', '\r\n'));

    expect(findRestoredAdrFiles(checkout, adrLock)).toEqual([
      file('preferences.md'),
    ]);
  });

  it('leaves a missing file to the hash comparison', () => {
    const adrLock = installAdrSkill();
    rmSync(path.join(checkout, adrDirectory, 'preferences.md'));

    expect(findRestoredAdrFiles(checkout, adrLock)).toEqual([]);
    expect(findChangedVendoredSkills(checkout, adrLock)).toEqual([adr]);
  });
});
