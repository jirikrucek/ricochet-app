import { expect, test } from '../fixtures';

import {
  DESKTOP,
  backLink,
  columnHeader,
  expectInOrder,
  openFromOverview,
  openOverview,
  shownCountries,
  summary,
} from './detail';

test.use({ viewport: DESKTOP });

test.describe('Visitor can return to the tournament overview they left', () => {
  test('Returning to the view the visitor left: tournaments in Czechia sorted by name from Z to A', async ({
    page,
  }) => {
    await openOverview(page, 'sort=name&direction=desc&country=CZ');
    await openFromOverview(page, 'Hvozd Cup', 'May 2026');

    await backLink(page).click();

    await expect(summary(page)).toHaveText('Showing 1–8 of 8');
    await expect(columnHeader(page, 'Name')).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    expect(new Set(await shownCountries(page))).toEqual(new Set(['CZ']));
    await expectInOrder(page, ['Hvozd Cup May 2026', 'Chrpa Open June 2026']);
  });

  test('Returning to the view the visitor left: page 2', async ({ page }) => {
    await openOverview(page, 'page=2');
    await openFromOverview(page, 'Alder Open', 'April 2025');

    await backLink(page).click();

    await expect(summary(page)).toHaveText('Showing 26–30 of 30');
  });

  test('Returning after a reload', async ({ page }) => {
    await openOverview(page, 'country=PL');
    const inPoland = await summary(page).textContent();
    await openFromOverview(page, 'Amber Open', 'September 2026');
    await page.reload();

    await backLink(page).click();

    await expect(summary(page)).toHaveText(inPoland ?? '');
    expect(new Set(await shownCountries(page))).toEqual(new Set(['PL']));
  });

  test('Going back in the browser', async ({ page }) => {
    await openOverview(page, 'country=PL');
    await openFromOverview(page, 'Amber Open', 'September 2026');

    await page.goBack();

    await expect(summary(page)).toBeVisible();
    expect(new Set(await shownCountries(page))).toEqual(new Set(['PL']));
  });

  test('Leaving a tournament opened from a shared link', async ({
    page,
    browser,
  }) => {
    await openOverview(page, 'country=PL');
    await openFromOverview(page, 'Amber Open', 'September 2026');
    // Another visitor, with a browser of their own.
    const context = await browser.newContext();
    const otherPage = await context.newPage();
    await otherPage.goto(page.url());

    await backLink(otherPage).click();

    await expect(otherPage).toHaveURL(/\/tournaments$/);
    await expect(summary(otherPage)).toHaveText('Showing 1–25 of 30');
    await expect(columnHeader(otherPage, 'Date')).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await context.close();
  });
});
