import { expect, test, type Locator } from '../fixtures';
import { DESKTOP, banner, openAt } from './shell';

async function expectImageToHaveLoaded(image: Locator) {
  await expect(image).toBeVisible();
  const loaded = await image.evaluate(
    (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
  );
  expect(loaded).toBe(true);
}

test.describe('Choosing a language translates the interface', () => {
  test('Switching to German on a wide screen', async ({ page }) => {
    await openAt(page, DESKTOP);

    await expect(
      page.getByRole('heading', { name: 'Ricochet App' }),
    ).toBeVisible();

    // The language selector is a Shadcn Select (combobox button + listbox popup)
    const trigger = banner(page).getByRole('combobox', { name: 'Language' });
    await expect(trigger).toBeVisible();

    // Open the dropdown and choose German (shown by its native name)
    await trigger.click();
    await page.getByRole('option', { name: 'Deutsch' }).click();

    // UI should now render in German
    await expect(page.getByText('Sprache', { exact: true })).toBeVisible();
    await expect(
      page.getByText('Die Initialisierung des Workspaces ist bereit.'),
    ).toBeVisible();
  });
});

test.describe('Language options display native names', () => {
  test('Native name shown regardless of active locale', async ({ page }) => {
    await page.goto('/');

    const trigger = page.locator('#language-trigger');
    await trigger.click();
    await page.getByRole('option', { name: 'Čeština' }).click();

    await trigger.click();
    await expect(page.getByRole('option', { name: 'English' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Deutsch' })).toBeVisible();
  });

  test("Selected language's native name shown when collapsed", async ({
    page,
  }) => {
    await page.goto('/');

    const trigger = page.locator('#language-trigger');
    await trigger.click();
    await page.getByRole('option', { name: 'Polski' }).click();

    await expect(trigger).toContainText('Polski');
  });
});

test.describe('Language options display a country flag icon', () => {
  test('Flag shown for each supported language', async ({ page }) => {
    await page.goto('/');

    const trigger = page.locator('#language-trigger');
    await trigger.click();

    const options = page.getByRole('option');
    await expect(options).toHaveCount(6);
    for (const option of await options.all()) {
      await expectImageToHaveLoaded(option.locator('img'));
    }
  });

  test('Flag shown when collapsed', async ({ page }) => {
    await page.goto('/');

    const trigger = page.locator('#language-trigger');
    await trigger.click();
    await page.getByRole('option', { name: 'Polski' }).click();

    await expectImageToHaveLoaded(trigger.locator('img'));
  });
});

test.describe('Flag icon is decorative to assistive technology', () => {
  test('Screen reader announces only the language name', async ({ page }) => {
    await page.goto('/');

    const trigger = page.locator('#language-trigger');
    await trigger.click();

    const option = page.getByRole('option', { name: 'Deutsch' });
    await expect(option).toBeVisible();
    await expect(option.locator('img')).toHaveAttribute('aria-hidden', 'true');

    await option.click();
    await expect(trigger).toContainText('Deutsch');
    await expect(trigger.locator('img')).toHaveAttribute('aria-hidden', 'true');
  });
});

test.describe('Page language follows the UI language', () => {
  const choices = [
    { from: 'Deutsch', language: 'English', name: 'English', code: 'en' },
    { from: 'English', language: 'Czech', name: 'Čeština', code: 'cs' },
    { from: 'English', language: 'German', name: 'Deutsch', code: 'de' },
    { from: 'English', language: 'Polish', name: 'Polski', code: 'pl' },
    { from: 'English', language: 'Dutch', name: 'Nederlands', code: 'nl' },
    { from: 'English', language: 'Hungarian', name: 'Magyar', code: 'hu' },
  ];

  for (const choice of choices) {
    test(`Choosing a language sets the page language: ${choice.language}`, async ({
      page,
    }) => {
      await page.goto('/');
      const trigger = page.locator('#language-trigger');
      if (choice.from !== 'English') {
        await trigger.click();
        await page.getByRole('option', { name: choice.from }).click();
        await expect(trigger).toContainText(choice.from);
        await expect(page.locator('html')).toHaveAttribute('lang', 'de');
      }

      await trigger.click();
      await page.getByRole('option', { name: choice.name }).click();

      await expect(trigger).toContainText(choice.name);
      await expect(page.locator('html')).toHaveAttribute('lang', choice.code);
    });
  }
});

// `locale` is a per-describe option, so each browser language gets its own
// describe, titled with the requirement like the one above.
test.describe('Page language follows the UI language', () => {
  test.use({ locale: 'cs-CZ' });

  test('A detected language sets the page language', async ({ page }) => {
    await page.goto('/players');

    await expect(page.locator('#language-trigger')).toContainText('Čeština');
    await expect(page.locator('html')).toHaveAttribute('lang', 'cs');
  });
});

test.describe('Page language follows the UI language', () => {
  test.use({ locale: 'fr-FR' });

  test('An unsupported browser language sets the page language to English', async ({
    page,
  }) => {
    await page.goto('/players');

    await expect(page.locator('#language-trigger')).toContainText('English');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
