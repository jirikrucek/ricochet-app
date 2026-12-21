import { describe, expect, it } from 'vitest';

import {
  exceptionsIn,
  findCopiedPassages,
  isCheckedDoc,
  wordsOf,
} from './duplicatePassages';

// Fifteen words, more than the twelve a copied passage needs.
const FACT =
  'Run every check even after one fails so a single run shows every failure at once';

describe('isCheckedDoc', () => {
  const local = new Set(['pr']);

  it.each([
    'AGENTS.md',
    'README.md',
    'DESIGN.md',
    'docs/guides/testing-guide.md',
    'docs/standards/harness-standard.md',
    '.github/claude/implement-prompt.md',
    '.agents/skills/pr/SKILL.md',
    '.agents/skills/pr/references/body.md',
  ])('reads %s', (file) => {
    expect(isCheckedDoc(file, local)).toBe(true);
  });

  it.each([
    'docs/adr/ADR0001-adopt-spa-platform-and-core-stack.md',
    'docs/audit/codebase-rejected-findings.md',
    'glossary/business.md',
    '.agents/skills/shadcn/SKILL.md',
    'src/app/App.tsx',
  ])('leaves out %s', (file) => {
    expect(isCheckedDoc(file, local)).toBe(false);
  });
});

describe('wordsOf', () => {
  it('lowercases words, keeps their lines and leaves out code and comments', () => {
    const text = [
      'Run `npm run verify` <!-- hidden',
      'still hidden --> Now.',
      '```sh',
      'npm run verify',
      '```',
      "Agent's docs/guides",
    ].join('\n');
    expect(wordsOf(text)).toEqual([
      { word: 'run', line: 1 },
      { word: 'npm', line: 1 },
      { word: 'run', line: 1 },
      { word: 'verify', line: 1 },
      { word: 'now', line: 2 },
      { word: "agent's", line: 6 },
      { word: 'docs/guides', line: 6 },
    ]);
  });
});

describe('findCopiedPassages', () => {
  const base = new Map([
    ['AGENTS.md', `# Agents\n\n${FACT}.\n`],
    ['docs/guides/testing-guide.md', '# Testing\n\nSee AGENTS.md.\n'],
  ]);

  it('names a passage a change copies into a second file, in both files', () => {
    const head = new Map([
      ...base,
      ['docs/guides/testing-guide.md', `# Testing\n\n**${FACT}**!\n`],
    ]);
    expect(findCopiedPassages(head, base)).toEqual([
      {
        file: 'AGENTS.md',
        firstLine: 3,
        lastLine: 3,
        alsoIn: ['docs/guides/testing-guide.md'],
        text: FACT.toLowerCase(),
      },
      {
        file: 'docs/guides/testing-guide.md',
        firstLine: 3,
        lastLine: 3,
        alsoIn: ['AGENTS.md'],
        text: FACT.toLowerCase(),
      },
    ]);
  });

  it('passes a copy that the base already held', () => {
    const copied = new Map([
      ...base,
      ['docs/guides/testing-guide.md', `# Testing\n\n${FACT}.\n`],
    ]);
    expect(findCopiedPassages(copied, copied)).toEqual([]);
  });

  it('fails the same edit made to both copies of an old copy', () => {
    const copied = new Map([
      ...base,
      ['docs/guides/testing-guide.md', `# Testing\n\n${FACT}.\n`],
    ]);
    const edited = `${FACT} and names each failed check by its npm script.`;
    const head = new Map([
      ['AGENTS.md', `# Agents\n\n${edited}\n`],
      ['docs/guides/testing-guide.md', `# Testing\n\n${edited}\n`],
    ]);
    expect(findCopiedPassages(head, copied).map(({ file }) => file)).toEqual([
      'AGENTS.md',
      'docs/guides/testing-guide.md',
    ]);
  });

  it('passes a run shorter than twelve words', () => {
    const head = new Map([
      ...base,
      [
        'docs/guides/testing-guide.md',
        '# Testing\n\nRun every check even after one fails.\n',
      ],
    ]);
    expect(findCopiedPassages(head, base)).toEqual([]);
  });

  it('passes a copy whose line holds an exception', () => {
    const guide = `# Testing\n\n${FACT}. <!-- duplicate-ok: quoted for the example; expires 2027-01-31; approved-by jirikrucek -->\n`;
    const head = new Map([
      [
        'AGENTS.md',
        `# Agents\n\n${FACT}. <!-- duplicate-ok: the guide quotes it; expires 2027-01-31; approved-by jirikrucek -->\n`,
      ],
      ['docs/guides/testing-guide.md', guide],
    ]);
    const exceptions = [...head].flatMap(
      ([file, text]) => exceptionsIn(file, text, '2026-12-21').exceptions,
    );
    expect(findCopiedPassages(head, base, exceptions)).toEqual([]);
  });
});

describe('exceptionsIn', () => {
  const marked = (expires: string) =>
    `${FACT}. <!-- duplicate-ok: the guide quotes it; expires ${expires}; approved-by jirikrucek -->`;

  it('takes an exception that expires today or later', () => {
    expect(
      exceptionsIn('AGENTS.md', marked('2026-12-21'), '2026-12-21'),
    ).toEqual({
      exceptions: [
        {
          file: 'AGENTS.md',
          line: 1,
          reason: 'the guide quotes it',
          expires: '2026-12-21',
          approvedBy: 'jirikrucek',
        },
      ],
      problems: [],
    });
  });

  it('fails an exception past its expiry day', () => {
    expect(
      exceptionsIn('AGENTS.md', marked('2026-12-20'), '2026-12-21'),
    ).toEqual({
      exceptions: [],
      problems: [
        {
          file: 'AGENTS.md',
          line: 1,
          reason: 'the exception expired on 2026-12-20',
        },
      ],
    });
  });

  it.each([
    '<!-- duplicate-ok: no expiry; approved-by jirikrucek -->',
    '<!-- duplicate-ok: no approver; expires 2027-01-31 -->',
    '<!-- duplicate-ok: expires 2027-01-31; approved-by jirikrucek -->',
  ])('fails a marker without its three fields: %s', (marker) => {
    const { exceptions, problems } = exceptionsIn(
      'AGENTS.md',
      marker,
      '2026-12-21',
    );
    expect(exceptions).toEqual([]);
    expect(problems).toHaveLength(1);
  });
});
