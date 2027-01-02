import { expect, test } from '../fixtures';

import {
  DESKTOP,
  SMALL_PHONE,
  bodyRows,
  expectHeadingsOnOneLine,
  listTable,
  openFromOverview,
  openOverview,
  useUiLanguage,
} from './detail';

test.use({ viewport: DESKTOP });

const languages = [
  {
    language: 'English',
    code: 'en',
    amberOpen: 'September 2026',
    heading: 'Results',
    columns: ['Place', 'Player', 'Nationality', 'Points'],
    nationality: 'Netherlands',
    aspenOpen: 'December 2025',
    message: 'No results yet',
  },
  {
    language: 'Czech',
    code: 'cs',
    amberOpen: 'září 2026',
    heading: 'Výsledky',
    columns: ['Místo', 'Hráč', 'Národnost', 'Body'],
    nationality: 'Nizozemsko',
    aspenOpen: 'prosinec 2025',
    message: 'Zatím žádné výsledky',
  },
  {
    language: 'German',
    code: 'de',
    amberOpen: 'September 2026',
    heading: 'Ergebnisse',
    columns: ['Platz', 'Spieler', 'Nationalität', 'Punkte'],
    nationality: 'Niederlande',
    aspenOpen: 'Dezember 2025',
    message: 'Noch keine Ergebnisse',
  },
  {
    language: 'Polish',
    code: 'pl',
    amberOpen: 'wrzesień 2026',
    heading: 'Wyniki',
    columns: ['Miejsce', 'Gracz', 'Narodowość', 'Punkty'],
    nationality: 'Niderlandy',
    aspenOpen: 'grudzień 2025',
    message: 'Nie ma jeszcze wyników',
  },
  {
    language: 'Dutch',
    code: 'nl',
    amberOpen: 'september 2026',
    heading: 'Resultaten',
    columns: ['Plaats', 'Speler', 'Nationaliteit', 'Punten'],
    nationality: 'Nederland',
    aspenOpen: 'december 2025',
    message: 'Nog geen resultaten',
  },
  {
    language: 'Hungarian',
    code: 'hu',
    amberOpen: '2026. szeptember',
    heading: 'Eredmények',
    columns: ['Hely', 'Játékos', 'Nemzetiség', 'Pont'],
    nationality: 'Hollandia',
    aspenOpen: '2025. december',
    message: 'Még nincsenek eredmények',
  },
] as const;

test.describe('Tournament results are translated into every supported UI language', () => {
  for (const {
    language,
    code,
    amberOpen,
    heading,
    columns,
    nationality,
    aspenOpen,
    message,
  } of languages) {
    test(`Results follow the UI language: ${language}`, async ({ page }) => {
      await useUiLanguage(page, code);
      await openOverview(page);

      await openFromOverview(page, 'Amber Open', amberOpen);

      await expect(
        page.getByRole('heading', { level: 2, name: heading, exact: true }),
      ).toBeVisible();
      await expect(listTable(page).getByRole('columnheader')).toHaveText([
        ...columns,
      ]);
      await expect(
        bodyRows(page)
          .filter({ hasText: 'Pieter de Vries' })
          .getByRole('img', { name: nationality, exact: true }),
      ).toBeVisible();
      await expectHeadingsOnOneLine(page);
      await page.setViewportSize(SMALL_PHONE);
      await expectHeadingsOnOneLine(page);
    });

    test(`Message for a tournament without results follows the UI language: ${language}`, async ({
      page,
    }) => {
      await useUiLanguage(page, code);
      await openOverview(page);

      await openFromOverview(page, 'Aspen Open', aspenOpen);

      await expect(page.getByText(message, { exact: true })).toBeVisible();
    });
  }
});
