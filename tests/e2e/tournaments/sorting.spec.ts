import { expect, test } from '../fixtures';

import {
  DESKTOP,
  columnHeader,
  expectInOrder,
  openOverview,
  sortButton,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

test.describe('Visitor can sort tournaments by name or date', () => {
  test('Sorting by name', async ({ page }) => {
    await openOverview(page);
    await expect(columnHeader(page, 'Date')).toHaveAttribute(
      'aria-sort',
      'descending',
    );

    await sortButton(page, 'Name').click();

    await expectInOrder(page, [
      'Alder Open April 2026',
      'Hazel Cup July 2026',
      'Maple Cup May 2026',
    ]);
    await expect(columnHeader(page, 'Name')).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await expect(
      sortButton(page, 'Name').locator('[data-sort-indicator="ascending"]'),
    ).toBeVisible();
    await expect(columnHeader(page, 'Date')).not.toHaveAttribute('aria-sort');
  });

  test('Reversing the sort direction', async ({ page }) => {
    await openOverview(page);

    await sortButton(page, 'Date').click();

    await expectInOrder(page, [
      'Basalt Cup January 2025',
      'Amber Open September 2025',
      'Harbour Cup January – February 2026',
    ]);
    await expect(columnHeader(page, 'Date')).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    // The table stays while the new order loads, so a keyboard visitor can go on.
    await expect(sortButton(page, 'Date')).toBeFocused();

    await sortButton(page, 'Date').click();

    await expect(columnHeader(page, 'Date')).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  test('Returning to the date sort', async ({ page }) => {
    await openOverview(page, 'sort=name&direction=asc');
    await expect(columnHeader(page, 'Name')).toHaveAttribute(
      'aria-sort',
      'ascending',
    );

    await sortButton(page, 'Date').click();

    await expectInOrder(page, [
      'Larch Open November 2026',
      'Quartz Cup March 2026',
      'Amber Open September 2025',
    ]);
    await expect(columnHeader(page, 'Date')).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });
});

test.describe('Tournament names sort by the rules of the UI language', () => {
  test('Editions of one tournament', async ({ page }) => {
    await openOverview(page);

    await sortButton(page, 'Name').click();

    // Alder Open tells this order from the default one, which lists it later.
    await expectInOrder(page, [
      'Alder Open April 2026',
      'Amber Open September 2026',
      'Amber Open September 2025',
    ]);
  });

  test('Name sort follows the current UI language', async ({
    page,
    context,
  }) => {
    await useUiLanguage(page, 'cs');
    await openOverview(page, 'sort=name&direction=asc');
    await expectInOrder(page, [
      'Hvozd Cup květen 2026',
      'Chrpa Open červen 2026',
    ]);

    const englishPage = await context.newPage();
    await useUiLanguage(englishPage, 'en');
    await openOverview(englishPage, 'sort=name&direction=asc');
    await expectInOrder(englishPage, [
      'Chrpa Open June 2026',
      'Hvozd Cup May 2026',
    ]);
  });
});
