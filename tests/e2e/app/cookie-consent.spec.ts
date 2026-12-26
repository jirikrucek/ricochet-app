import { expect, test } from '../fixtures';
import {
  chooseGerman,
  cookiePrompt,
  footerPolicyLink,
  openPolicy,
} from './cookies';

test.describe('Informed choice on first visit', () => {
  test.use({ locale: 'cs-CZ' });

  test('Reading the policy before deciding', async ({ page }) => {
    await page.goto('/');
    const title = 'Zásady používání cookies';
    const link = cookiePrompt(page, 'Přizpůsobení').getByRole('button', {
      name: title,
    });
    let policy = await openPolicy(page, link);
    await expect(policy).toHaveAccessibleName(title);
    await expect(policy).toContainText('Sentry');
    await expect(policy).toContainText('i když přizpůsobení odmítnete');
    await expect(policy).toContainText('záznam o každé návštěvě');
    await expect(policy).toContainText('IP adresu');
    await expect(policy).toContainText(
      'uložíme váš jazyk do úložiště prohlížeče',
    );
    await expect(
      policy.getByRole('button', { name: 'Přijmout' }),
    ).toBeVisible();
    await expect(
      policy.getByRole('button', { name: 'Odmítnout' }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
    const footerLink = footerPolicyLink(page, title);
    policy = await openPolicy(page, footerLink);
    await policy.getByRole('button', { name: 'Odmítnout' }).click();
    await expect(link).toHaveCount(0);
    policy = await openPolicy(page, footerLink);
    await expect(policy).toContainText('Přizpůsobení jste odmítli.');
  });
});

test.describe('Keyboard focus after a choice', () => {
  test.use({ locale: 'en-US' });

  test('Deciding with the keyboard', async ({ page }) => {
    await page.goto('/');
    await cookiePrompt(page)
      .getByRole('button', { name: 'Decline' })
      .press('Enter');
    await expect(cookiePrompt(page)).toHaveCount(0);
    await expect(page.getByRole('main')).toBeFocused();

    // Undecided again, this time deciding in the policy the prompt opens.
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const policy = await openPolicy(
      page,
      cookiePrompt(page).getByRole('button', { name: 'Cookie policy' }),
    );
    await policy.getByRole('button', { name: 'Accept' }).press('Enter');
    await expect(policy).toHaveCount(0);
    await expect(cookiePrompt(page)).toHaveCount(0);
    await expect(page.getByRole('main')).toBeFocused();
  });
});

test.describe('Remember and revise the decision', () => {
  test.use({ locale: 'en-US' });

  test('Switching language before a decision', async ({ page }) => {
    await page.goto('/');
    await chooseGerman(page);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(cookiePrompt(page)).toBeVisible();
  });

  test('Declining and returning', async ({ page }) => {
    await page.goto('/');
    await cookiePrompt(page).getByRole('button', { name: 'Decline' }).click();
    await expect(cookiePrompt(page)).toHaveCount(0);
    await chooseGerman(page);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(cookiePrompt(page)).toHaveCount(0);
    const policy = await openPolicy(page, footerPolicyLink(page));
    await expect(policy).toContainText('You declined personalization.');
    await expect(policy.getByRole('button', { name: 'Accept' })).toBeVisible();
  });

  test('Accepting after a refusal', async ({ page }) => {
    await page.goto('/');
    await cookiePrompt(page).getByRole('button', { name: 'Decline' }).click();
    await chooseGerman(page);
    const policy = await openPolicy(
      page,
      footerPolicyLink(page, 'Cookie-Richtlinie'),
    );
    await policy.getByRole('button', { name: 'Akzeptieren' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(cookiePrompt(page, 'Personalisierung')).toHaveCount(0);
  });

  test('Withdrawing approval', async ({ page }) => {
    await page.goto('/');
    await cookiePrompt(page).getByRole('button', { name: 'Accept' }).click();
    await chooseGerman(page);
    const policy = await openPolicy(
      page,
      footerPolicyLink(page, 'Cookie-Richtlinie'),
    );
    await expect(policy).toContainText(
      'Sie haben die Personalisierung akzeptiert.',
    );
    await policy.getByRole('button', { name: 'Ablehnen' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(cookiePrompt(page)).toHaveCount(0);
  });
});
