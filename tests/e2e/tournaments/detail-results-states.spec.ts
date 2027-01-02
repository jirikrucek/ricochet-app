import { expect, test } from '../fixtures';

import {
  DESKTOP,
  RESULTS_API,
  detail,
  listTable,
  openFromOverview,
  openOverview,
  shownResults,
} from './detail';

// These tests intercept the request behind the results for states the seed can't
// produce (docs/standards/testing-standard.md).

test.use({ viewport: DESKTOP });

test.describe('Tournament results load and fail on their own', () => {
  test('Results are loading', async ({ page }) => {
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(RESULTS_API, async (route) => {
      await held;
      await route.fallback();
    });
    await openOverview(page);

    await openFromOverview(page, 'Amber Open', 'September 2026');

    const loading = page.getByRole('status', { name: 'Loading results' });
    await expect(loading).toBeVisible();
    await expect(detail(page, 'Date')).toHaveText('September 12 – 13, 2026');
    await expect(detail(page, 'Venue')).toContainText('Amber Sports Hall');
    await expect(detail(page, 'Country')).toHaveText('Poland');
    await expect(listTable(page)).toHaveCount(0);
    release();
    await expect(listTable(page)).toBeVisible();
    await expect(loading).toHaveCount(0);
  });

  test('Retry after the results fail to load', async ({
    page,
    allowConsoleErrors,
    allowSentryReports,
  }) => {
    // The browser logs the failed request, and the shared query cache reports
    // the failed query to Sentry, with its key.
    allowConsoleErrors(/status of 500 .*\/rest\/v1\/tournament_results\?/);
    allowSentryReports(/"queryKey":\["tournament_results"/);
    await page.route(RESULTS_API, (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Internal Server Error' }),
      }),
    );
    await openOverview(page);
    await openFromOverview(page, 'Amber Open', 'September 2026');
    const alert = page.getByRole('alert');
    await expect(alert).toContainText("The results couldn't be loaded.");
    await expect(detail(page, 'Date')).toHaveText('September 12 – 13, 2026');
    await expect(detail(page, 'Venue')).toContainText('Amber Sports Hall');
    await expect(detail(page, 'Country')).toHaveText('Poland');

    await page.unroute(RESULTS_API);
    await alert.getByRole('button', { name: 'Retry' }).click();

    expect((await shownResults(page))[0]).toBe('1 Pieter de Vries NL 100');
    await expect(alert).toHaveCount(0);
  });
});
