import { expect, test } from '../fixtures';

import {
  DESKTOP,
  TOURNAMENT_API,
  backLink,
  openFromOverview,
  openOverview,
  rowFor,
  tournamentHeading,
} from './detail';

// Two of these tests intercept the request behind the tournament for states the
// seed can't produce (docs/standards/testing-standard.md).

test.use({ viewport: DESKTOP });

test.describe('Tournament detail page shows loading, error, and missing states', () => {
  test('Tournament is loading', async ({ page }) => {
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(TOURNAMENT_API, async (route) => {
      await held;
      await route.fallback();
    });
    await openOverview(page);

    await rowFor(page, 'Amber Open', 'September 2026')
      .getByRole('link', { name: 'Amber Open' })
      .click();

    await expect(
      page.getByRole('status', { name: 'Loading the tournament' }),
    ).toBeVisible();
    await expect(tournamentHeading(page, 'Amber Open')).toHaveCount(0);
    release();
    await expect(tournamentHeading(page, 'Amber Open')).toBeVisible();
  });

  test('Retry after a tournament fails to load', async ({
    page,
    allowConsoleErrors,
    allowSentryReports,
  }) => {
    // The browser logs the failed request, and the shared query cache reports
    // the failed query to Sentry, with its key.
    allowConsoleErrors(/status of 500 .*\/rest\/v1\/tournaments\?/);
    allowSentryReports(/"queryKey":\["tournaments"/);
    await openOverview(page);
    await openFromOverview(page, 'Amber Open', 'September 2026');
    await page.route(TOURNAMENT_API, (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Internal Server Error' }),
      }),
    );
    await page.reload();
    const alert = page.getByRole('alert');
    await expect(alert).toContainText("The tournament couldn't be loaded.");
    await expect(backLink(page)).toBeVisible();

    await page.unroute(TOURNAMENT_API);
    await alert.getByRole('button', { name: 'Retry' }).click();

    await expect(tournamentHeading(page, 'Amber Open')).toBeVisible();
    await expect(alert).toHaveCount(0);
  });

  for (const url of ['/tournaments/999999', '/tournaments/abc']) {
    test(`Tournament that doesn't exist: ${url}`, async ({ page }) => {
      await page.goto(url);

      await expect(
        tournamentHeading(page, "This tournament doesn't exist"),
      ).toBeVisible();
      await expect(backLink(page)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0);
    });
  }
});
