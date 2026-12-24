import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const eslint = new ESLint();
const api = 'src/modules/players/data-access/api/fetchPlayersPage.ts';
const domain = 'src/modules/players/domain/types/playerOverviewSearch.ts';
const ui = 'src/modules/players/ui/PlayerTable.tsx';

async function lint(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return result!.messages.map(({ ruleId }) => ruleId);
}

// The first, type-aware lint can outlast a test's time limit in CI.
beforeAll(() => lint('', ui), 30_000);

describe('the source import and fetch rules', () => {
  it.each([
    [api, "import '@/modules/players/data-access/api/playerRow'"],
    [ui, "void import('../domain/types/player')"],
    [api, "void import('@tanstack/react-query')"],
    [domain, 'void import(`i18next`)'],
  ])('rejects %s with %s', async (file, code) => {
    expect(await lint(code, file)).toContain('project/source-imports');
  });

  it.each(['globalThis.fetch', 'window["fetch"]', 'self?.fetch'])(
    'rejects %s in domain code',
    async (expression) => {
      expect(await lint(`void ${expression}`, domain)).toContain(
        'no-restricted-properties',
      );
    },
  );

  it('allows relative siblings, aliased imports from another folder, and UI packages in UI', async () => {
    expect(
      await lint(
        [
          "import './pageRange'",
          "import '@/modules/players/domain/types/player'",
          "void import('react')",
        ].join('\n'),
        ui,
      ),
    ).toEqual([]);
  });
});
