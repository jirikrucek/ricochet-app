import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { readRepositoryReferences } from './repositoryReferences';

describe('readRepositoryReferences', () => {
  let root: string;

  beforeAll(() => {
    root = mkdtempSync(path.join(tmpdir(), 'repository-references-test-'));
    const write = (file: string) => {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), 'x\n');
    };
    write('docs/tracked.md');
    write('docs/new.md');
    write('new-folder/file.md');
    write('ignored/file.md');
    writeFileSync(path.join(root, '.gitignore'), 'ignored/\n');
    execFileSync('git', ['-C', root, 'init', '-q']);
    execFileSync('git', ['-C', root, 'add', 'docs/tracked.md', '.gitignore']);
  });

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it('calls a file on disk that git does not track untracked, not existing', () => {
    const { repository } = readRepositoryReferences(root);
    expect(repository.exists('docs/new.md')).toBe(false);
    expect(repository.untracked('docs/new.md')).toBe(true);
    expect(repository.untracked('new-folder/')).toBe(true);
  });

  it('does not call a tracked, ignored or missing path untracked', () => {
    const { repository } = readRepositoryReferences(root);
    expect(repository.untracked('docs/tracked.md')).toBe(false);
    expect(repository.untracked('ignored/file.md')).toBe(false);
    expect(repository.untracked('docs/gone.md')).toBe(false);
    expect(repository.untracked('docs/*.md')).toBe(false);
  });

  it('does not call a path in .git or outside the repository untracked', () => {
    const { repository } = readRepositoryReferences(root);
    expect(repository.untracked('.git/HEAD')).toBe(false);
    expect(repository.untracked('../outside.md')).toBe(false);
  });
});
