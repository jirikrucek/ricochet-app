import { expect, test } from '../fixtures';

test.describe('Informed choice on first visit', () => {
  test.use({ locale: 'cs-CZ' });

  test('Reading the policy before deciding', async ({ page }) => {
    await page.goto('/');
    const link = page
      .getByRole('region', { name: 'Přizpůsobení' })
      .getByRole('button', { name: 'Zásady používání cookies' });
    await link.press('Enter');
    const policy = page.getByRole('dialog', {
      name: 'Zásady používání cookies',
    });
    await expect(policy).toContainText('Sentry');
    await expect(policy).toContainText('i když přizpůsobení odmítnete');
    await expect(policy).toContainText('i18nextLng');
    await expect(
      policy.getByRole('button', { name: 'Přijmout' }),
    ).toBeVisible();
    await expect(
      policy.getByRole('button', { name: 'Odmítnout' }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
    const footer = page
      .getByRole('contentinfo')
      .getByRole('button', { name: 'Zásady používání cookies' });
    await footer.click();
    await policy.getByRole('button', { name: 'Odmítnout' }).click();
    await expect(link).toHaveCount(0);
    await footer.click();
    await expect(policy).toContainText('odmítli');
    await expect(policy).not.toHaveAttribute('data-starting-style', '');
    await expect(policy).toHaveCSS('opacity', '1');
  });
});

test.describe('Remember and revise the decision', () => {
  test.use({ locale: 'en-US' });

  test('Switching language before a decision', async ({ page }) => {
    await page.goto('/');
    await page.locator('#language-trigger').click();
    await page.getByRole('option', { name: 'Deutsch' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(
      page.getByRole('region', { name: 'Personalization' }),
    ).toBeVisible();
  });

  test('Declining and returning', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('region', { name: 'Personalization' })
      .getByRole('button', { name: 'Decline' })
      .click();
    await expect(
      page.getByRole('region', { name: 'Personalization' }),
    ).toHaveCount(0);
    await page.locator('#language-trigger').click();
    await page.getByRole('option', { name: 'Deutsch' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(
      page.getByRole('region', { name: 'Personalization' }),
    ).toHaveCount(0);
    await page
      .getByRole('contentinfo')
      .getByRole('button', { name: 'Cookie policy' })
      .click();
    await expect(page.getByRole('dialog')).toContainText(
      'You declined personalization.',
    );
    const policy = page.getByRole('dialog');
    await expect(policy.getByRole('button', { name: 'Accept' })).toBeVisible();
    // The accessible dialog appears one frame before the fade begins.
    await expect(policy).not.toHaveAttribute('data-starting-style', '');
    await expect(policy).toHaveCSS('opacity', '1');
  });

  test('Accepting after a refusal', async ({ page }) => {
    await page.goto('/');
    const prompt = page.getByRole('region', { name: 'Personalization' });
    await prompt.getByRole('button', { name: 'Decline' }).click();
    await page.locator('#language-trigger').click();
    await page.getByRole('option', { name: 'Deutsch' }).click();
    await page
      .getByRole('contentinfo')
      .getByRole('button', { name: 'Cookie-Richtlinie' })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Akzeptieren' })
      .click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(
      page.getByRole('region', { name: 'Personalisierung' }),
    ).toHaveCount(0);
  });

  test('Withdrawing approval', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('region', { name: 'Personalization' })
      .getByRole('button', { name: 'Accept' })
      .click();
    await page.locator('#language-trigger').click();
    await page.getByRole('option', { name: 'Deutsch' }).click();
    await page
      .getByRole('contentinfo')
      .getByRole('button', { name: 'Cookie-Richtlinie' })
      .click();
    const policy = page.getByRole('dialog');
    await expect(policy).toContainText(
      'Sie haben die Personalisierung akzeptiert.',
    );
    await policy.getByRole('button', { name: 'Ablehnen' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(
      page.getByRole('region', { name: 'Personalization' }),
    ).toHaveCount(0);
  });
});
