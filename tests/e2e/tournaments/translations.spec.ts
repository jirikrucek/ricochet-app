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
    filters: 'Filters',
    heading: 'Tournaments',
    columns: ['Name', 'Date', 'Country'],
    date: 'September 2026',
  },
  {
    language: 'Czech',
    code: 'cs',
    filters: 'Filtry',
    heading: 'Turnaje',
    columns: ['Název', 'Datum', 'Země'],
    date: 'září 2026',
  },
  {
    language: 'German',
    code: 'de',
    filters: 'Filter',
    heading: 'Turniere',
    columns: ['Name', 'Datum', 'Land'],
    date: 'September 2026',
  },
  {
    language: 'Polish',
    code: 'pl',
    filters: 'Filtry',
    heading: 'Turnieje',
    columns: ['Nazwa', 'Data', 'Kraj'],
    date: 'wrzesień 2026',
  },
  {
    language: 'Dutch',
    code: 'nl',
    filters: 'Filters',
    heading: 'Toernooien',
    columns: ['Naam', 'Datum', 'Land'],
    date: 'september 2026',
  },
  {
    language: 'Hungarian',
    code: 'hu',
    filters: 'Szűrők',
    heading: 'Tornák',
    columns: ['Név', 'Dátum', 'Ország'],
    date: '2026. szeptember',
  },
];

test.describe('Tournament overview is translated into every supported UI language', () => {
  for (const { language, code, filters, heading, columns, date } of languages) {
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
      await expect(
        page.getByRole('button', { name: filters, exact: true }),
      ).toBeVisible();
      await expect(rowFor(page, 'Amber Open', date)).toHaveCount(1);
    });
  }
});
