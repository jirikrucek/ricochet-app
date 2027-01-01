import { expect, test } from '../fixtures';

import { DESKTOP, detail, openFromOverview, openOverview } from './detail';

test.use({ viewport: DESKTOP });

test.beforeEach(async ({ page }) => {
  await openOverview(page);
  await openFromOverview(page, 'Amber Open', 'September 2026');
});

test.describe('Venue links to its place in Google Maps', () => {
  test('Opening the venue in Google Maps', async ({ page, context }) => {
    // The seed's map links lead to a made-up host, answered here.
    const map = 'https://maps.example.com/amber-sports-hall';
    await context.route(map, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<h1>Map</h1>' }),
    );
    const url = page.url();
    const newTab = context.waitForEvent('page');

    await detail(page, 'Venue').getByRole('link').click();

    await expect(await newTab).toHaveURL(map);
    await expect(page).toHaveURL(url);
  });

  test('Screen reader announces where the venue link leads', async ({
    page,
  }) => {
    const link = detail(page, 'Venue').getByRole('link', {
      name: 'Amber Sports Hall (opens Google Maps in a new tab)',
      exact: true,
    });
    await expect(link).toBeVisible();
    // What tells a sighted visitor the same.
    await expect(link.locator('svg')).toBeVisible();
  });
});
