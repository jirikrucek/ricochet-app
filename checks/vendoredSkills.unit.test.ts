import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { findChangedVendoredSkills } from './vendoredSkills';

const example =
  'f65b62b6580a4d9474d8baa1ed998e86a49c731ed399a52cc3c99364511414a5';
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
});
