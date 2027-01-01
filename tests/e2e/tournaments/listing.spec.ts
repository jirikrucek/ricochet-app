import { expect, test } from '../fixtures';

import {
  DESKTOP,
  SMALL_PHONE,
  TOURNAMENTS_API,
  expectInOrder,
  expectNoHorizontalOverflow,
  expectTournamentsListed,
  fulfillRows,
  listTable,
  openOverview,
  rowFor,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

test.describe('Tournament overview lists every tournament in a table', () => {
  test('Tournaments shown with name, month, and host country', async ({
    page,
  }) => {
    await openOverview(page);

    await expect(listTable(page).getByRole('columnheader')).toHaveText([
      'Name',
      'Date',
      'Country',
    ]);
    const row = rowFor(page, 'Amber Open', 'September 2026');
    await expect(row).toHaveCount(1);
    await expect(row.locator('img')).toHaveAttribute('data-country', 'PL');
  });

  test('Tournament that runs into the next month', async ({ page }) => {
    await openOverview(page);

    await expect(
      rowFor(page, 'Harbour Cup', 'January – February 2026'),
    ).toHaveCount(1);
  });

  test('Tournament table kept on a phone', async ({ page }) => {
    await openOverview(page, '', SMALL_PHONE);

    await expectTournamentsListed(page);
    await expect(listTable(page).getByRole('columnheader')).toHaveText([
      'Name',
      'Date',
      'Country',
    ]);
    await expectNoHorizontalOverflow(page);

    // The seed has no name this long, so intercept the request
    // (docs/standards/testing-standard.md).
    const name = 'Ricochetmeisterschaften'.repeat(4);
    await page.route(TOURNAMENTS_API, (route) =>
      fulfillRows(route, [
        {
          id: 1,
          name,
          host_country: 'DE',
          start_date: '2026-09-12',
          end_date: '2026-10-01',
        },
      ]),
    );
    await openOverview(page, '', SMALL_PHONE);

    await expect(page.getByRole('cell', { name })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('Host country is shown as a flag with a localized country name', () => {
  test('Host country named in the current UI language', async ({ page }) => {
    await useUiLanguage(page, 'cs');
    await openOverview(page);

    await expect(
      rowFor(page, 'Birch Cup', 'květen 2026').getByRole('img', {
        name: 'Německo',
        exact: true,
      }),
    ).toBeVisible();
  });

  test('Tooltip shows the country name', async ({ page }) => {
    await useUiLanguage(page, 'en');
    await openOverview(page);
    const flag = rowFor(page, 'Hazel Cup', 'July 2026').getByRole('img', {
      name: 'Hungary',
      exact: true,
    });
    const tooltip = page.getByRole('tooltip');

    await flag.hover();
    await expect(tooltip).toHaveText('Hungary');

    await page.mouse.move(0, 0);
    await expect(tooltip).toBeHidden();
    await flag.focus();
    await expect(tooltip).toHaveText('Hungary');
  });
});

test.describe('Tournaments are sorted by date, newest first, by default', () => {
  test('Default order is newest first', async ({ page }) => {
    await openOverview(page);

    await expectInOrder(page, [
      'Larch Open November 2026',
      'Quartz Cup March 2026',
      'Linden Cup September 2025',
    ]);
  });

  test('Tournaments in the same month', async ({ page }) => {
    await openOverview(page);

    await expectInOrder(page, [
      'Linden Cup September 2026',
      'Amber Open September 2026',
    ]);
  });

  test('Tournaments that end on the same day', async ({ page }) => {
    await openOverview(page);

    await expectInOrder(page, [
      'Birch Cup May 2026',
      'Maple Cup May 2026',
      'Granite Open May 2026',
    ]);
  });
});
