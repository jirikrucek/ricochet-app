import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { buildPlayer } from '@/modules/players/domain/types/playerMocks';
import frenchFlag from '@/assets/flags/fr.svg';
import i18n from '@/lib/i18n';
import { PlayerTable } from './PlayerTable';

afterEach(cleanup);

describe('PlayerTable nationality', () => {
  // Written out here, not read from the locale files, so an edit to a
  // translation has to change a test too.
  it.each([
    ['en', 'France'],
    ['cs', 'Francie'],
    ['de', 'Frankreich'],
    ['pl', 'Francja'],
    ['nl', 'Frankrijk'],
    ['hu', 'Franciaország'],
  ])(
    'shows a French player with the French flag, named in %s',
    async (language, france) => {
      await i18n.changeLanguage(language);
      render(
        <PlayerTable
          tableRef={null}
          captionRef={null}
          rows={[buildPlayer({ nationality: 'FR' })]}
          sort="rank"
          direction="asc"
          onSort={() => {}}
        />,
      );

      const flag = screen.getByRole('img', { name: france });
      expect(flag.querySelector('img')?.getAttribute('src')).toBe(frenchFlag);

      act(() => flag.focus());

      expect((await screen.findByRole('tooltip')).textContent).toBe(france);
    },
  );
});

describe('PlayerTable rank and points', () => {
  it('shows rank first and points last, and says when a player has no rank', async () => {
    await i18n.changeLanguage('en');
    render(
      <PlayerTable
        tableRef={null}
        captionRef={null}
        rows={[
          buildPlayer({ id: 1, rank: 3, points: 80 }),
          buildPlayer({ id: 2, points: 0 }),
        ]}
        sort="rank"
        direction="asc"
        onSort={() => {}}
      />,
    );

    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['Rank', 'Surname', 'First name', 'Nationality', 'Points']);
    const [ranked, unranked] = screen
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell'));
    expect(ranked.at(0)?.textContent).toBe('3');
    expect(ranked.at(-1)?.textContent).toBe('80');
    expect(within(unranked[0]).getByText('No rank')).toBeTruthy();
    expect(unranked.at(-1)?.textContent).toBe('0');
  });
});
