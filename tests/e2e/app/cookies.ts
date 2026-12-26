import { expect, type Locator, type Page } from '@playwright/test';

export function cookiePrompt(page: Page, name = 'Personalization') {
  return page.getByRole('region', { name });
}

export function footerPolicyLink(page: Page, name = 'Cookie policy') {
  return page.getByRole('contentinfo').getByRole('button', { name });
}

// Opens the policy with the given link and returns its sheet once it has faded
// in. The sheet is in the page one frame before its fade begins, so the
// accessibility check of a test that ends there could measure faded colours.
export async function openPolicy(page: Page, link: Locator) {
  await link.press('Enter');
  const policy = page.getByRole('dialog');
  await expect(policy).not.toHaveAttribute('data-starting-style', '');
  await expect(policy).toHaveCSS('opacity', '1');
  return policy;
}

export async function chooseGerman(page: Page) {
  await page.locator('#language-trigger').click();
  await page.getByRole('option', { name: 'Deutsch' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
}
