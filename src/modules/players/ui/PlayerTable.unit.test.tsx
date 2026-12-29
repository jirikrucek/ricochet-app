import { act, cleanup, render, screen } from '@testing-library/react';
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
          sort="asc"
          onToggleSort={() => {}}
        />,
      );

      const flag = screen.getByRole('img', { name: france });
      expect(flag.querySelector('img')?.getAttribute('src')).toBe(frenchFlag);

      act(() => flag.focus());

      expect((await screen.findByRole('tooltip')).textContent).toBe(france);
    },
  );
});
