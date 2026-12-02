import { expect, test, type Page } from '../fixtures';

import {
  filtersPanel,
  openFiltersPanel,
  openOverview,
  useUiLanguage,
} from '../players/overview';
import { DESKTOP, banner } from './shell';

test.use({ viewport: DESKTOP });

test.beforeEach(async ({ page }) => {
  await useUiLanguage(page, 'en');
});

// A floating panel runs no animation when its computed animation is `none`.
// The tests read the style, not pixels (ADR 0009). They guard against the
// animation coming back, for example by importing `tw-animate-css` again, and
// pass on a build that never animated.
const NO_ANIMATION = 'none';

function hungarianFlag(page: Page) {
  return page.getByRole('img', { name: 'Hungary', exact: true }).first();
}

test.describe('Floating panels open and close without animation', () => {
  test('Filters popover opens without animation', async ({ page }) => {
    await openOverview(page);

    await openFiltersPanel(page);

    await expect(filtersPanel(page)).toBeVisible();
    await expect(filtersPanel(page)).toHaveCSS('animation-name', NO_ANIMATION);
  });

  test('Tooltip appears without animation', async ({ page }) => {
    await openOverview(page, 'nationality=HU');

    await hungarianFlag(page).focus();

    await expect(page.getByRole('tooltip')).toHaveText('Hungary');
    await expect(page.getByRole('tooltip')).toHaveCSS(
      'animation-name',
      NO_ANIMATION,
    );
  });

  test('Select list opens without animation', async ({ page }) => {
    await openOverview(page);

    await banner(page).getByRole('combobox', { name: 'Language' }).click();

    const list = page.locator('[data-slot="select-content"]');
    await expect(list).toBeVisible();
    await expect(list).toHaveCSS('animation-name', NO_ANIMATION);
  });
});
