import { expect, test } from '../fixtures';

import {
  DESKTOP,
  columnHeader,
  chooseFilter,
  expectInOrder,
  openOverview,
  shownCountries,
  sortButton,
  summary,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

test.beforeEach(async ({ page }) => {
  await useUiLanguage(page, 'en');
});

test.describe('The tournament view is kept in the URL', () => {
  test('Shared link opens the same tournaments', async ({ page, browser }) => {
    await openOverview(page);
    await chooseFilter(page, 'Country', 'Czechia');
    await expect(summary(page)).toHaveText('Showing 1–8 of 8');
    await sortButton(page, 'Name').click();
    await expect(columnHeader(page, 'Name')).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await sortButton(page, 'Name').click();
    await expect(columnHeader(page, 'Name')).toHaveAttribute(
      'aria-sort',
      'descending',
    );

    // Another visitor, with a browser of their own.
    const context = await browser.newContext();
    const otherPage = await context.newPage();
    await otherPage.goto(page.url());

    await expect(summary(otherPage)).toHaveText('Showing 1–8 of 8');
    await expect(columnHeader(otherPage, 'Name')).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    expect(new Set(await shownCountries(otherPage))).toEqual(new Set(['CZ']));
    await expectInOrder(otherPage, [
      'Linden Cup September 2025',
      'Linden Cup September 2026',
      'Hvozd Cup May 2026',
      'Chrpa Open June 2026',
    ]);
    await context.close();
  });

  test('Default tournament view has a clean URL', async ({ page }) => {
    await openOverview(page);
    await sortButton(page, 'Name').click();
    await expect(page).toHaveURL(/\/tournaments\?/);

    await sortButton(page, 'Date').click();

    await expect(page).toHaveURL(/\/tournaments$/);
  });

  test('Going back to the previous tournament view', async ({ page }) => {
    await openOverview(page);
    await sortButton(page, 'Name').click();
    await expectInOrder(page, [
      'Alder Open April 2026',
      'Larch Open November 2026',
    ]);

    await page.goBack();

    await expectInOrder(page, [
      'Larch Open November 2026',
      'Alder Open April 2026',
    ]);
    await expect(columnHeader(page, 'Date')).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  const invalidValues: { search: string; expectedErrors?: RegExp[] }[] = [
    {
      search: 'page=9',
      // Intended, as for the players: the backend answers a page beyond the last
      // with 416 before the overview falls back to page 1, and the browser logs it.
      expectedErrors: [/status of 416 .*\/rest\/v1\/rpc\/tournaments_sorted/],
    },
    { search: 'country=XX' },
    { search: 'sort=venue' },
    { search: 'direction=up' },
  ];

  for (const { search, expectedErrors = [] } of invalidValues) {
    test(`Invalid tournament URL values fall back to the defaults: ${search}`, async ({
      page,
      allowConsoleErrors,
    }) => {
      allowConsoleErrors(...expectedErrors);

      await openOverview(page, search);

      // Every default at once: page 1, every country, and the newest first.
      await expect(summary(page)).toHaveText('Showing 1–25 of 30');
      await expect(columnHeader(page, 'Date')).toHaveAttribute(
        'aria-sort',
        'descending',
      );
      await expectInOrder(page, [
        'Larch Open November 2026',
        'Alder Open April 2026',
      ]);
    });
  }
});
