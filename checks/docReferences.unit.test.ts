import { describe, expect, it } from 'vitest';

import {
  applyExceptions,
  findBrokenReferences,
  findOutsideReferences,
  headingAnchors,
  repoLocalSkills,
  skillsNotVerbFirst,
  staleExemptions,
  type BrokenReference,
  type Exception,
  type ReferenceKinds,
} from './docReferences';

const repository = {
  exists: (relativePath: string) =>
    [
      'AGENTS.md',
      'checks/docReferences.ts',
      'tools/prettier/markdown.mjs',
      'docs/',
      'docs/guides/',
      'docs/guides/testing-guide.md',
      'docs/references/',
      'docs/references/accessibility-checklist.md',
      '.agents/skills/frontend-ui-engineering/references/shared/accessibility-checklist.md',
    ].includes(relativePath),
  untracked: (relativePath: string) =>
    relativePath === 'docs/guides/new-guide.md',
  anchors: (relativePath: string) =>
    relativePath === 'docs/guides/testing-guide.md'
      ? new Set(['seed', 'run-the-tests', 'run-the-tests-1', 'café', '100'])
      : undefined,
  skills: new Set(['pr', 'assess-code-health']),
};

const all: ReferenceKinds = { links: true, skills: true, paths: 'all' };

function brokenIn(
  text: string,
  { file = 'docs/standards/x.md', kinds = all } = {},
) {
  return findBrokenReferences({ file, text, kinds }, repository).map(
    ({ line, reference }) => `${line}: ${reference}`,
  );
}

describe('headingAnchors', () => {
  it("gives each heading GitHub's anchor", () => {
    expect([
      ...headingAnchors(
        [
          '# Issue Tracker Guide',
          '## In a Claude Code cloud session',
          '### Whose comments to act on? (`gh`, REST)',
          '## A [link](x.md) and **bold** ##',
          '## 🚀 Launch',
          '## <b>Tagged</b> and <i>plain</i>',
          '#  Run the tests',
          '## Run the tests',
          '## Café_au-lait',
          '#hashtag is no heading',
          '```md',
          '## In a code block',
          '```',
        ].join('\n'),
      ),
    ]).toEqual([
      'issue-tracker-guide',
      'in-a-claude-code-cloud-session',
      'whose-comments-to-act-on-gh-rest',
      'a-link-and-bold',
      '-launch',
      'tagged-and-plain',
      'run-the-tests',
      'run-the-tests-1',
      'café_au-lait',
    ]);
  });
});

describe('findBrokenReferences', () => {
  const reasonsIn = (text: string) =>
    findBrokenReferences(
      { file: 'docs/standards/x.md', text, kinds: all },
      repository,
    ).map(({ reason }) => reason);

  it('says a path is untracked when it is on disk but git does not track it', () => {
    expect(
      reasonsIn(
        ['`docs/guides/new-guide.md`', '[new](../guides/new-guide.md)'].join(
          '\n\n',
        ),
      ),
    ).toEqual([
      'docs/guides/new-guide.md is untracked: stage it with git add, since the check reads the files git tracks',
      'docs/guides/new-guide.md is untracked: stage it with git add, since the check reads the files git tracks',
    ]);
  });

  it('keeps the "no file at" and "no file or folder at" messages for a path that is nowhere', () => {
    expect(
      reasonsIn(
        ['`docs/guides/gone.md`', '[gone](../guides/gone.md)'].join('\n\n'),
      ),
    ).toEqual([
      'no file at docs/guides/gone.md',
      'no file or folder at docs/guides/gone.md',
    ]);
  });

  it('resolves links from the document folder, or the root with a leading /', () => {
    expect(
      brokenIn(
        [
          '[ok](../guides/testing-guide.md#seed)',
          '[ok](/AGENTS.md)',
          '[moved](../guides/e2e-tests.md)',
          '[gone](/docs/references/definition-of-done.md)',
          'A [reference-style][ok] link and [another][moved].',
          '[ok]: ../guides/testing-guide.md',
          '  [moved]: ../guides/e2e-tests.md#seed',
          '- [x] 7. **Verify**: not a definition',
        ].join('\n'),
      ),
    ).toEqual([
      '3: ../guides/e2e-tests.md',
      '4: /docs/references/definition-of-done.md',
      '7: ../guides/e2e-tests.md#seed',
    ]);
  });

  it("finds a link's #anchor that names no heading in a Markdown file", () => {
    expect(
      brokenIn(
        [
          '[ok](../guides/testing-guide.md#seed)',
          '[ok](../guides/testing-guide.md#Run-the-tests-1)',
          '[renamed](../guides/testing-guide.md#seeding)',
          '[no heading to check](/AGENTS.md#anything)',
          '[gone](../guides/e2e-tests.md#seed)',
          '[ok]: ../guides/testing-guide.md#seed',
          '[renamed]: ../guides/testing-guide.md#seeding',
          '[encoded](../guides/testing-guide.md#caf%C3%A9)',
          '[malformed escape](../guides/testing-guide.md#100%)',
        ].join('\n'),
      ),
    ).toEqual([
      '3: ../guides/testing-guide.md#seeding',
      '5: ../guides/e2e-tests.md#seed',
      '7: ../guides/testing-guide.md#seeding',
      '9: ../guides/testing-guide.md#100%',
    ]);
  });

  it('skips URLs, anchors within the page, placeholders and code blocks', () => {
    expect(
      brokenIn(
        [
          '[a](https://example.com/x.md) [b](#part) [c](<comment URL>)',
          '```md',
          '[d](missing.md) `/missing-skill` `docs/missing.md`',
          '```',
        ].join('\n'),
      ),
    ).toEqual([]);
  });

  it('skips indented fences, and a longer fence holding a shorter one', () => {
    expect(
      brokenIn(
        [
          '1. Run it:',
          '   ```bash',
          '   cat docs/missing.md && /missing-skill',
          '   ```',
          '````markdown',
          '```',
          '[inner](missing.md)',
          '```',
          '[still inside](missing.md)',
          '````',
          '[after](gone.md)',
        ].join('\n'),
      ),
    ).toEqual(['11: gone.md']);
  });

  it('finds a skill named as /name or as the `name` skill that is not installed', () => {
    expect(
      brokenIn(
        [
          'Run `/pr`, then /assess-code-health.',
          'Run `/openspec-propose`, or run /implement-spec next.',
          'Call the `writing-for-agents` skill.',
        ].join('\n'),
      ),
    ).toEqual([
      '2: /openspec-propose',
      '2: /implement-spec',
      '3: `writing-for-agents` skill',
    ]);
  });

  it('does not read paths, regexes or listed words as skills', () => {
    expect(
      brokenIn(
        [
          'Read `package.json`/build-tool scripts and docs/guides/x.',
          'Allow `allowConsoleErrors(/status of 500/)`.',
          'Save to `/tmp`, then /clear the context.',
        ].join('\n'),
        { kinds: { links: false, skills: true, paths: false } },
      ),
    ).toEqual([]);
  });

  it('checks backticked repository paths, files and folders', () => {
    expect(
      brokenIn(
        [
          'See `docs/guides/testing-guide.md:20` in `docs/guides/`.',
          'See `docs/references/definition-of-done.md` in `src/client-api/`.',
          'Not paths: `openspec/changes/<name>/`, `src/**/*.ts`, `supabase/setup-cli`, `README.md`.',
        ].join('\n'),
      ),
    ).toEqual([
      '2: docs/references/definition-of-done.md',
      '2: src/client-api/',
    ]);
  });

  it('reports a missing file under checks/', () => {
    expect(
      brokenIn(
        'See `checks/docReferences.ts`, `checks/removed.ts`, and `/checks/removed.ts`.',
      ),
    ).toEqual(['1: checks/removed.ts', '1: /checks/removed.ts']);
  });

  it('reports a missing file under tools/', () => {
    expect(
      brokenIn('See `tools/prettier/markdown.mjs` and `tools/removed.mjs`.'),
    ).toEqual(['1: tools/removed.mjs']);
  });

  it('reports paths under retired workspace roots in a guide', () => {
    expect(
      brokenIn(
        'Use `apps/web/x.ts`, `packages/shared/x.ts`, or `/apps/web`. The old apps/web path was removed.',
        { file: 'docs/guides/x.md' },
      ),
    ).toEqual(['1: apps/web/x.ts', '1: packages/shared/x.ts', '1: /apps/web']);
  });

  it('checks backticked paths in an accepted ADR', () => {
    expect(
      brokenIn(
        '# ADR 0100: Example\n\n- Status: Accepted\n\nUse `apps/web/x.ts` and `checks/removed.ts`.',
        {
          file: 'docs/adr/ADR0100-example.md',
          kinds: { ...all, paths: 'files' },
        },
      ),
    ).toEqual(['5: apps/web/x.ts', '5: checks/removed.ts']);
  });

  it('allows historical backticked paths in a superseded ADR and checks links', () => {
    expect(
      brokenIn(
        '# ADR 0100: Example\n\n- Status: Superseded by ADR 0101\n\nUse `apps/web/x.ts` and `checks/removed.ts`. See [the decision](gone.md).',
        {
          file: 'docs/adr/ADR0100-example.md',
          kinds: { ...all, paths: 'files' },
        },
      ),
    ).toEqual(['5: gone.md']);
  });

  it('checks only files when the paths kind is files, resolving ../ from the document', () => {
    expect(
      brokenIn(
        [
          'See `../../../docs/references/accessibility-checklist.md`.',
          'See `../../references/accessibility-checklist.md`.',
          'Example folders: `docs/runbooks/`, `public/r`.',
        ].join('\n'),
        {
          file: '.agents/skills/frontend-ui-engineering/SKILL.md',
          kinds: { links: true, skills: true, paths: 'files' },
        },
      ),
    ).toEqual(['2: ../../references/accessibility-checklist.md']);
  });

  it("resolves a skill's own references/ paths from the document", () => {
    expect(
      brokenIn(
        [
          'See `references/shared/accessibility-checklist.md`.',
          'See `references/shared/security-checklist.md#owasp`.',
        ].join('\n'),
        {
          file: '.agents/skills/frontend-ui-engineering/SKILL.md',
          kinds: { links: true, skills: true, paths: 'files' },
        },
      ),
    ).toEqual(['2: references/shared/security-checklist.md#owasp']);
  });
});

describe('findOutsideReferences', () => {
  const skillRepository = {
    exists: (relativePath: string) =>
      [
        'AGENTS.md',
        'checks/',
        'checks/docReferences.ts',
        'docs/standards/',
        'NOTES.md',
        'references/shared.md',
        'src',
        '.agents/skills/write-issue/NOTES.md',
        '.agents/skills/write-issue/agents/openai.yaml',
        '.agents/skills/pr/SKILL.md',
      ].includes(relativePath),
  };
  const outsideIn = (
    text: string,
    file = '.agents/skills/write-issue/SKILL.md',
  ) =>
    findOutsideReferences({ file, text }, skillRepository).map(
      ({ line, reference }) => `${line}: ${reference}`,
    );

  it("finds links and paths that leave the skill's folder", () => {
    expect(
      outsideIn(
        [
          'Follow the [guide](../../../docs/guides/issue-tracker-guide.md).',
          'Read `docs/standards/` and [the rules](/AGENTS.md).',
          'See `../pr/SKILL.md`, `.agents/skills/pr/SKILL.md` and `.agents/skills/write-issue/../pr/SKILL.md`.',
          'Then run the Definition of Done in `AGENTS.md#definition-of-done`.',
          'The check is `checks/docReferences.ts:12`, in `checks/`.',
          'Or reach it as `./../../../AGENTS.md`, or as [the rules][rules].',
          '[rules]: ../../../AGENTS.md',
          'From the root: `/AGENTS.md` and `/docs/standards/`, but not `/pr` or `/tmp`.',
        ].join('\n'),
      ),
    ).toEqual([
      '1: ../../../docs/guides/issue-tracker-guide.md',
      '2: docs/standards/',
      '2: /AGENTS.md',
      '3: ../pr/SKILL.md',
      '3: .agents/skills/pr/SKILL.md',
      '3: .agents/skills/write-issue/../pr/SKILL.md',
      '4: AGENTS.md#definition-of-done',
      '5: checks/docReferences.ts:12',
      '5: checks/',
      '6: ./../../../AGENTS.md',
      '7: ../../../AGENTS.md',
      '8: /AGENTS.md',
      '8: /docs/standards/',
    ]);
  });

  it('allows references inside the folder, other skills, URLs and code blocks', () => {
    expect(
      outsideIn(
        [
          'See [mechanics](SKILL-MECHANICS.md), `references/x.md` and `.agents/skills/write-issue/agents/`.',
          'Keep `NOTES.md`, `agents/openai.yaml` and `references/shared.md`, files of its own.',
          'Its [folder](.) is also `.claude/skills/write-issue/SKILL.md`, through the symlink, and `./NOTES.md`.',
          'Then run /pr, or read [the spec](https://example.com/x.md).',
          'Fill in `README.md` and `src`, which the repository root lacks or are no paths.',
          '```bash',
          'cat docs/guides/testing-guide.md',
          '```',
        ].join('\n'),
      ),
    ).toEqual([]);
  });

  it('checks only documents in a skill folder', () => {
    expect(outsideIn('Read `docs/standards/`.', 'docs/guides/x.md')).toEqual(
      [],
    );
  });
});

describe('staleExemptions', () => {
  const outsideReference = (file: string): BrokenReference => ({
    file,
    line: 1,
    reference: 'docs/adr/',
    reason: 'leaves the folder',
  });

  it('reports an exempt skill that is gone, or references nothing outside', () => {
    expect(
      staleExemptions(
        ['exempt-a', 'exempt-b', 'removed-skill'],
        new Set(['exempt-a', 'exempt-b']),
        [outsideReference('.agents/skills/exempt-a/SKILL.md')],
      ),
    ).toEqual([
      {
        skill: 'exempt-b',
        why: 'it references nothing outside its folder',
      },
      { skill: 'removed-skill', why: 'no such repo-local skill' },
    ]);
  });
});

describe('skillsNotVerbFirst', () => {
  it('reports each skill whose first word is not an allowed verb', () => {
    expect(
      skillsNotVerbFirst(
        [
          'write-issue',
          'scope-creep',
          'audit',
          'issue',
          'writer-issue',
          'issue-write',
        ],
        new Set(['write', 'audit']),
      ),
    ).toEqual(['issue', 'issue-write', 'scope-creep', 'writer-issue']);
  });
});

describe('repoLocalSkills', () => {
  it('leaves out vendored skills and skills generated by OpenSpec', () => {
    const skill = (author: string) =>
      `---\nname: x\nmetadata:\n  author: ${author}\n---\n\nBody naming author: openspec.`;
    expect(
      repoLocalSkills(
        new Map([
          ['issue', '---\nname: issue\n---\n\nauthor: openspec'],
          ['tdd', skill('mattpocock')],
          ['openspec-explore', skill('openspec')],
          ['openspec-quoted', skill('"openspec"')],
          ['openspec-crlf', skill('openspec').replaceAll('\n', '\r\n')],
        ]),
        new Set(['tdd']),
      ),
    ).toEqual(new Set(['issue']));
  });
});

describe('applyExceptions', () => {
  const reference = (file: string): BrokenReference => ({
    file,
    line: 1,
    reference: '`code-review` skill',
    reason: 'no skill',
  });
  const exception = (file: string, expires: string): Exception => ({
    file,
    reference: '`code-review` skill',
    reason: 'vendored',
    expires,
    approvedBy: 'someone',
  });

  it('allows a matching reference until the exception expires', () => {
    const result = applyExceptions(
      [reference('a.md'), reference('b.md')],
      [exception('a.md', '2027-01-01')],
      '2027-01-01',
    );

    expect(result.broken.map(({ file }) => file)).toEqual(['b.md']);
    expect(result.stale).toEqual([]);
  });

  it('reports an expired exception and stops allowing its reference', () => {
    const result = applyExceptions(
      [reference('a.md')],
      [exception('a.md', '2026-12-31')],
      '2027-01-01',
    );

    expect(result.broken.map(({ file }) => file)).toEqual(['a.md']);
    expect(result.stale.map(({ why }) => why)).toEqual([
      'expired on 2026-12-31',
    ]);
  });

  it('reports an exception that matches no broken reference', () => {
    const result = applyExceptions(
      [],
      [exception('a.md', '2027-12-31')],
      '2027-01-01',
    );

    expect(result.stale.map(({ why }) => why)).toEqual([
      'the reference is fixed or gone',
    ]);
  });
});
