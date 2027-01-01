import { expect, test } from '../fixtures';

import {
  DESKTOP,
  HOST_COUNTRIES_API,
  TOURNAMENTS_API,
  expectTournamentsListed,
  fulfillRows,
  listTable,
  openOverview,
  pagination,
  removeFilter,
} from './overview';

// These tests intercept the requests behind the overview for states the seed can't
// produce (docs/standards/testing-standard.md). A country without tournaments is in
// the seed's reach, so its test needs no interception.

test.use({ viewport: DESKTOP });

test.describe('Tournament overview shows loading, error, and empty states', () => {
  test('Tournaments are loading', async ({ page }) => {
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(TOURNAMENTS_API, async (route) => {
      await held;
      await route.fallback();
    });

    await openOverview(page);

    await expect(
      page.getByRole('status', { name: 'Loading tournaments' }),
    ).toBeVisible();
    await expect(listTable(page)).toHaveCount(0);
    release();
    await expectTournamentsListed(page);
  });

  test('Retry after tournaments fail to load', async ({
    page,
    allowConsoleErrors,
    allowSentryReports,
  }) => {
    // The browser logs the failed request, and the shared query cache reports
    // the failed query to Sentry, with its key.
    allowConsoleErrors(/status of 500 .*\/rest\/v1\/rpc\/tournaments_sorted/);
    allowSentryReports(/"queryKey":\["tournaments_sorted"/);
    await page.route(TOURNAMENTS_API, (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Internal Server Error' }),
      }),
    );
    await openOverview(page);
    const alert = page.getByRole('alert');
    await expect(alert).toContainText("Tournaments couldn't be loaded.");

    await page.unroute(TOURNAMENTS_API);
    await alert.getByRole('button', { name: 'Retry' }).click();

    await expectTournamentsListed(page);
    await expect(alert).toHaveCount(0);
  });

  test('No tournaments exist', async ({ page }) => {
    await page.route(TOURNAMENTS_API, (route) => fulfillRows(route, []));
    await page.route(HOST_COUNTRIES_API, (route) => fulfillRows(route, []));

    await openOverview(page);

    await expect(page.getByText('No tournaments yet')).toBeVisible();
    await expect(listTable(page)).toHaveCount(0);
    await expect(pagination(page)).toHaveCount(0);
  });

  test('No tournaments match the filter', async ({ page }) => {
    await openOverview(page, 'country=FR');

    await expect(
      page.getByText('No tournaments match the selected filters'),
    ).toBeVisible();
    const chip = removeFilter(page, 'France');
    await expect(chip).toContainText('France');
    await expect(chip.locator('img[data-country="FR"]')).toBeVisible();
  });
});
