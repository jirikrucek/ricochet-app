import { expect, test } from '../fixtures';

import {
  DESKTOP,
  appliedFilters,
  chooseFilter,
  filterSelect,
  openFiltersPanel,
  openOverview,
  removeFilter,
  shownCountries,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

test.beforeEach(async ({ page }) => {
  await useUiLanguage(page, 'en');
});

test.describe('Visitor can filter tournaments by host country', () => {
  test('Filtering by one host country', async ({ page }) => {
    await openOverview(page);

    await chooseFilter(page, 'Country', 'Poland');

    await expect
      .poll(async () => new Set(await shownCountries(page)))
      .toEqual(new Set(['PL']));
    const chip = removeFilter(page, 'Poland');
    await expect(chip).toContainText('Poland');
    await expect(chip.locator('img[data-country="PL"]')).toBeVisible();
  });

  test('Only host countries of existing tournaments are offered', async ({
    page,
  }) => {
    await openOverview(page);

    await openFiltersPanel(page);
    await filterSelect(page, 'Country').click();

    const options = page.getByRole('option');
    await expect(options).toHaveText([
      'All',
      'Czechia',
      'Germany',
      'Hungary',
      'Netherlands',
      'Poland',
      'United Kingdom',
    ]);
    await expect(options.locator('img[data-country]')).toHaveCount(6);
  });

  test('Removing the host country filter', async ({ page }) => {
    await openOverview(page, 'country=PL');
    await expect
      .poll(async () => new Set(await shownCountries(page)))
      .toEqual(new Set(['PL']));

    await removeFilter(page, 'Poland').click();

    await expect
      .poll(async () => new Set(await shownCountries(page)).size)
      .toBe(6);
    await expect(appliedFilters(page)).toHaveCount(0);
  });
});
