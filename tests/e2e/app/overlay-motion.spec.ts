import { expect, test } from '../fixtures';

import {
  filterSelect,
  filtersPanel,
  openFiltersPanel,
  openOverview,
  useUiLanguage,
} from '../players/overview';
import { DESKTOP } from './shell';

test.use({ viewport: DESKTOP });

test.beforeEach(async ({ page }) => {
  await useUiLanguage(page, 'en');
});

// A floating panel animates when its computed animation is not `none`. The
// tests read the style, not pixels (ADR 0009).
const ANIMATES = 'none';

function selectList(page: import('@playwright/test').Page) {
  return page.locator('[data-slot="select-content"]');
}

function hungarianFlag(page: import('@playwright/test').Page) {
  return page.getByRole('img', { name: 'Hungary', exact: true }).first();
}

test.describe('Floating panels animate when they open and close', () => {
  test('Filters popover animates when it opens', async ({ page }) => {
    await openOverview(page);

    await openFiltersPanel(page);

    await expect(filtersPanel(page)).not.toHaveCSS('animation-name', ANIMATES);
  });

  test('Select list animates when it opens', async ({ page }) => {
    await openOverview(page);
    await openFiltersPanel(page);

    await filterSelect(page, 'Nationality').click();

    await expect(selectList(page)).toBeVisible();
    await expect(selectList(page)).not.toHaveCSS('animation-name', ANIMATES);
  });

  test('Tooltip animates when it opens', async ({ page }) => {
    await openOverview(page, 'nationality=HU');

    await hungarianFlag(page).focus();

    await expect(page.getByRole('tooltip')).toHaveText('Hungary');
    await expect(page.getByRole('tooltip')).not.toHaveCSS(
      'animation-name',
      ANIMATES,
    );
  });

  test('Floating panel animates when it closes', async ({ page }) => {
    await openOverview(page);
    await openFiltersPanel(page);
    await expect(filtersPanel(page)).toBeVisible();
    // The closing panel is gone within 100ms, so record what it looks like
    // from inside the page instead of racing it.
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { seenAnimations: string[] }).seenAnimations = seen;
      new MutationObserver(() => {
        const panel = document.querySelector('[data-slot="popover-content"]');
        if (panel) seen.push(getComputedStyle(panel).animationName);
      }).observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
      });
    });

    await page.keyboard.press('Escape');

    await expect(filtersPanel(page)).toHaveCount(0);
    const seen = await page.evaluate(
      () => (window as unknown as { seenAnimations: string[] }).seenAnimations,
    );
    expect(seen.length).toBeGreaterThan(0);
    expect(seen).not.toContain(ANIMATES);
  });
});
