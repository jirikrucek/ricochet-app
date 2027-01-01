import { expect, test } from '../fixtures';

import {
  DESKTOP,
  listTable,
  openOverview,
  rowFor,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

const languages = [
  {
    language: 'English',
    code: 'en',
    heading: 'Tournaments',
    columns: ['Name', 'Date', 'Country'],
    date: 'September 2026',
  },
  {
    language: 'Czech',
    code: 'cs',
    heading: 'Turnaje',
    columns: ['Název', 'Datum', 'Země'],
    date: 'září 2026',
  },
  {
    language: 'German',
    code: 'de',
    heading: 'Turniere',
    columns: ['Name', 'Datum', 'Land'],
    date: 'September 2026',
  },
  {
    language: 'Polish',
    code: 'pl',
    heading: 'Turnieje',
    columns: ['Nazwa', 'Data', 'Kraj'],
    date: 'wrzesień 2026',
  },
  {
    language: 'Dutch',
    code: 'nl',
    heading: 'Toernooien',
    columns: ['Naam', 'Datum', 'Land'],
    date: 'september 2026',
  },
  {
    language: 'Hungarian',
    code: 'hu',
    heading: 'Tornák',
    columns: ['Név', 'Dátum', 'Ország'],
    date: '2026. szeptember',
  },
];

test.describe('Tournament overview is translated into every supported UI language', () => {
  for (const { language, code, heading, columns, date } of languages) {
    test(`Tournament text and dates follow the UI language: ${language}`, async ({
      page,
    }) => {
      await useUiLanguage(page, code);

      await openOverview(page);

      await expect(
        page.getByRole('heading', { level: 1, name: heading, exact: true }),
      ).toBeVisible();
      await expect(listTable(page).getByRole('columnheader')).toHaveText(
        columns,
      );
      await expect(rowFor(page, 'Amber Open', date)).toHaveCount(1);
    });
  }
});
