import { expect, test, type Page } from '../fixtures';

import {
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
const NO_ANIMATION = 'none';

function hungarianFlag(page: Page) {
  return page.getByRole('img', { name: 'Hungary', exact: true }).first();
}

// A closing panel is gone within 100ms, so record what it looks like from
// inside the page instead of racing it. Only the closing state proves an exit
// animation: the entrance animation name stays set on an open panel.
function recordClosingAnimation(page: Page, slot: string) {
  return page.evaluateHandle((slot) => {
    const seen: string[] = [];
    new MutationObserver(() => {
      const panel = document.querySelector(`[data-slot="${slot}"]`);
      if (panel?.hasAttribute('data-closed')) {
        seen.push(getComputedStyle(panel).animationName);
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
    });
    return seen;
  }, slot);
}

test.describe('Floating panels animate when they open and close', () => {
  test('Filters popover animates when it opens', async ({ page }) => {
    await openOverview(page);

    await openFiltersPanel(page);

    await expect(filtersPanel(page)).not.toHaveCSS(
      'animation-name',
      NO_ANIMATION,
    );
  });

  test('Tooltip animates when it opens', async ({ page }) => {
    await openOverview(page, 'nationality=HU');

    await hungarianFlag(page).focus();

    await expect(page.getByRole('tooltip')).toHaveText('Hungary');
    await expect(page.getByRole('tooltip')).not.toHaveCSS(
      'animation-name',
      NO_ANIMATION,
    );
  });

  test('Floating panel animates when it closes', async ({ page }) => {
    await openOverview(page);
    await openFiltersPanel(page);
    await expect(filtersPanel(page)).toBeVisible();
    const seen = await recordClosingAnimation(page, 'popover-content');

    await page.keyboard.press('Escape');

    await expect(filtersPanel(page)).toHaveCount(0);
    const names = await seen.jsonValue();
    expect(names.length).toBeGreaterThan(0);
    expect(names).not.toContain(NO_ANIMATION);
  });

  test('Tooltip animates when it closes', async ({ page }) => {
    await openOverview(page, 'nationality=HU');
    await hungarianFlag(page).focus();
    await expect(page.getByRole('tooltip')).toHaveText('Hungary');
    const seen = await recordClosingAnimation(page, 'tooltip-content');

    await page.keyboard.press('Escape');

    await expect(page.getByRole('tooltip')).toHaveCount(0);
    const names = await seen.jsonValue();
    expect(names.length).toBeGreaterThan(0);
    expect(names).not.toContain(NO_ANIMATION);
  });
});

test.describe('Floating panels do not animate for a visitor who prefers reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('Filters popover opens without motion', async ({ page }) => {
    await openOverview(page);

    await openFiltersPanel(page);

    await expect(filtersPanel(page)).toBeVisible();
    await expect(filtersPanel(page)).toHaveCSS('animation-name', NO_ANIMATION);
  });

  test('Tooltip appears without motion', async ({ page }) => {
    await openOverview(page, 'nationality=HU');

    await hungarianFlag(page).focus();

    await expect(page.getByRole('tooltip')).toHaveText('Hungary');
    await expect(page.getByRole('tooltip')).toHaveCSS(
      'animation-name',
      NO_ANIMATION,
    );
  });
});
