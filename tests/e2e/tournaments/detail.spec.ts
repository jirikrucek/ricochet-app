import { expect, test } from '../fixtures';

import {
  DESKTOP,
  SMALL_PHONE,
  TOURNAMENT_API,
  detail,
  expectNoHorizontalOverflow,
  openFromOverview,
  openOverview,
  rowFor,
  tournamentHeading,
} from './detail';

test.use({ viewport: DESKTOP });

test.describe('Tournament detail page shows one tournament', () => {
  test('Opening a tournament from the overview', async ({ page }) => {
    // Short enough that the visitor has to scroll to the tournament.
    await openOverview(page, '', { width: 1280, height: 300 });
    await rowFor(page, 'Amber Open', 'September 2026').evaluate((row) =>
      row.scrollIntoView({ block: 'center' }),
    );
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await openFromOverview(page, 'Amber Open', 'September 2026');

    await expect(page).toHaveURL(/\/tournaments\/\d+$/);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(detail(page, 'Date')).toHaveText('September 12 – 13, 2026');
    await expect(detail(page, 'Venue')).toContainText('Amber Sports Hall');
    await expect(detail(page, 'Country')).toHaveText('Poland');
    await expect(
      detail(page, 'Country').locator('img[data-country="PL"]'),
    ).toBeVisible();
  });

  test('Opening a shared link to a tournament', async ({ page, browser }) => {
    await openOverview(page);
    await openFromOverview(page, 'Amber Open', 'September 2026');

    // Another visitor, with a browser of their own.
    const context = await browser.newContext();
    const otherPage = await context.newPage();
    await otherPage.goto(page.url());

    await expect(tournamentHeading(otherPage, 'Amber Open')).toBeVisible();
    await expect(detail(otherPage, 'Date')).toHaveText(
      'September 12 – 13, 2026',
    );
    await context.close();
  });

  test('Tournament of one day', async ({ page }) => {
    await openOverview(page);

    await openFromOverview(page, 'Aspen Open', 'December 2025');

    await expect(detail(page, 'Date')).toHaveText('December 7, 2025');
  });

  test('Tournament detail page on a phone', async ({ page }) => {
    await openOverview(page, '', SMALL_PHONE);

    await openFromOverview(page, 'Amber Open', 'September 2026');

    await expect(detail(page, 'Date')).toBeVisible();
    await expect(detail(page, 'Venue')).toBeVisible();
    await expect(detail(page, 'Country')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // The seed has no name this long, and one word can't wrap at a space.
    await page.route(TOURNAMENT_API, async (route) => {
      const response = await route.fetch();
      const [tournament] = (await response.json()) as object[];
      await route.fulfill({
        response,
        json: [{ ...tournament, venue_name: 'Mehrzweckhalle'.repeat(5) }],
      });
    });
    await page.reload();
    await expect(detail(page, 'Venue')).toContainText('Mehrzweckhalle');
    await expectNoHorizontalOverflow(page);
  });
});
