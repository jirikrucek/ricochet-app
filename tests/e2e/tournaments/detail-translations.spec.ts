import { expect, test } from '../fixtures';

import {
  DESKTOP,
  backLink,
  detail,
  openFromOverview,
  openOverview,
  useUiLanguage,
} from './detail';

test.use({ viewport: DESKTOP });

const languages = [
  {
    language: 'English',
    code: 'en',
    months: 'September 2026',
    back: 'Back to tournaments',
    date: ['Date', 'September 12 – 13, 2026'],
    venue: 'Venue',
    country: ['Country', 'Poland'],
  },
  {
    language: 'Czech',
    code: 'cs',
    months: 'září 2026',
    back: 'Zpět na turnaje',
    date: ['Datum', '12.–13. 9. 2026'],
    venue: 'Místo konání',
    country: ['Země', 'Polsko'],
  },
  {
    language: 'German',
    code: 'de',
    months: 'September 2026',
    back: 'Zurück zu den Turnieren',
    date: ['Datum', '12.–13. September 2026'],
    venue: 'Austragungsort',
    country: ['Land', 'Polen'],
  },
  {
    language: 'Polish',
    code: 'pl',
    months: 'wrzesień 2026',
    back: 'Wróć do turniejów',
    date: ['Data', '12–13 września 2026'],
    venue: 'Miejsce',
    country: ['Kraj', 'Polska'],
  },
  {
    language: 'Dutch',
    code: 'nl',
    months: 'september 2026',
    back: 'Terug naar de toernooien',
    date: ['Datum', '12–13 september 2026'],
    venue: 'Locatie',
    country: ['Land', 'Polen'],
  },
  {
    language: 'Hungarian',
    code: 'hu',
    months: '2026. szeptember',
    back: 'Vissza a tornákhoz',
    date: ['Dátum', '2026. szeptember 12–13.'],
    venue: 'Helyszín',
    country: ['Ország', 'Lengyelország'],
  },
] as const;

test.describe('Tournament detail page is translated into every supported UI language', () => {
  for (const {
    language,
    code,
    months,
    back,
    date,
    venue,
    country,
  } of languages) {
    test(`Tournament detail page follows the UI language: ${language}`, async ({
      page,
    }) => {
      await useUiLanguage(page, code);
      await openOverview(page);

      await openFromOverview(page, 'Amber Open', months);

      await expect(backLink(page, back)).toBeVisible();
      await expect(detail(page, date[0])).toHaveText(date[1]);
      await expect(detail(page, venue)).toContainText('Amber Sports Hall');
      await expect(detail(page, country[0])).toHaveText(country[1]);
    });
  }
});
