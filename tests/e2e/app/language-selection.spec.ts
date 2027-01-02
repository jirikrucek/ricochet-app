import { expect, test, type Locator, type Page } from '../fixtures';
import { DESKTOP, PHONE, banner, boxOf, menu, openAt, openMenu } from './shell';

// The bundler names a language's file after its file in src/locales/.
const GERMAN_FILE = /\/assets\/de-[\w-]+\.js$/;
const GERMAN_FILE_MISSING =
  /Failed to load module script.*MIME type of "text\/html".*\/assets\/de-/;
const CHUNK_LOAD_REPORT = /"failure":"chunk-load"/;

// A deploy that changed the German texts replaced the file this page knows.
// Vercel then answers with index.html, as vercel.json's rewrite tells it to.
async function removeGermanFile(page: Page) {
  await page.route(GERMAN_FILE, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  );
}

async function chooseLanguage(page: Page, trigger: Locator, name: string) {
  await trigger.click();
  await page.getByRole('option', { name }).click();
}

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

test.describe("A language that can't load is explained", () => {
  test.beforeEach(({ allowConsoleErrors, allowSentryReports }) => {
    allowConsoleErrors(GERMAN_FILE_MISSING);
    allowSentryReports(CHUNK_LOAD_REPORT);
  });

  test("Chosen language can't be loaded", async ({ page }) => {
    await removeGermanFile(page);
    await openAt(page, DESKTOP);
    const trigger = banner(page).getByRole('combobox', { name: 'Language' });

    await chooseLanguage(page, trigger, 'Deutsch');

    const message = banner(page).getByRole('alert');
    await expect(message).toContainText(
      "Deutsch couldn't be loaded. Reload the page, then choose it again.",
    );
    const triggerBox = await boxOf(trigger);
    const messageBox = await boxOf(message);
    expect(messageBox.y).toBeGreaterThanOrEqual(
      triggerBox.y + triggerBox.height,
    );
    expect(messageBox.x + messageBox.width).toBeLessThanOrEqual(DESKTOP.width);
    await expect(trigger).toContainText('English');
    await expect(
      page.getByRole('heading', { name: 'Ricochet App' }),
    ).toBeVisible();
  });

  test('Message follows the current UI language', async ({ page }) => {
    await removeGermanFile(page);
    await openAt(page, DESKTOP);
    const trigger = page.locator('#language-trigger');
    await chooseLanguage(page, trigger, 'Čeština');
    await expect(trigger).toContainText('Čeština');

    await chooseLanguage(page, trigger, 'Deutsch');

    await expect(banner(page).getByRole('alert')).toContainText(
      'Jazyk Deutsch se nepodařilo načíst. Obnovte stránku a vyberte ho znovu.',
    );
  });

  test("Chosen language can't be loaded from the phone menu", async ({
    page,
  }) => {
    await removeGermanFile(page);
    await openAt(page, PHONE);
    await openMenu(page);
    const trigger = menu(page).getByRole('combobox', { name: 'Language' });

    await chooseLanguage(page, trigger, 'Deutsch');

    const message = menu(page).getByRole('alert');
    await expect(message).toContainText("Deutsch couldn't be loaded.");
    const triggerBox = await boxOf(trigger);
    expect((await boxOf(message)).y).toBeGreaterThanOrEqual(
      triggerBox.y + triggerBox.height,
    );

    // On a phone held sideways the menu scrolls to the message's buttons.
    await page.setViewportSize({ width: 568, height: 320 });
    const close = message.getByRole('button', { name: 'Close' });
    await close.scrollIntoViewIfNeeded();
    await expect(close).toBeInViewport({ ratio: 0.9 });
  });

  test('Reloading the page from the message', async ({ page }) => {
    await removeGermanFile(page);
    await openAt(page, DESKTOP);
    const trigger = page.locator('#language-trigger');
    await chooseLanguage(page, trigger, 'Deutsch');
    const reload = banner(page).getByRole('button', { name: 'Reload page' });
    await expect(reload).toBeVisible();

    // The reloaded page knows the new file.
    await page.unroute(GERMAN_FILE);
    const loaded = page.waitForEvent('load');
    await reload.click();
    await loaded;
    await chooseLanguage(page, trigger, 'Deutsch');

    await expect(trigger).toContainText('Deutsch');
    await expect(page.getByText('Sprache', { exact: true })).toBeVisible();
  });
});

test.describe('The language message stays until the visitor acts', () => {
  test.beforeEach(({ allowConsoleErrors, allowSentryReports }) => {
    allowConsoleErrors(/net::ERR_INTERNET_DISCONNECTED.*\/assets\/de-/);
    allowSentryReports(CHUNK_LOAD_REPORT);
  });

  async function failToLoadGerman(page: Page) {
    await page.route(
      GERMAN_FILE,
      (route) => route.abort('internetdisconnected'),
      { times: 1 },
    );
    await openAt(page, DESKTOP);
    const trigger = page.locator('#language-trigger');
    await chooseLanguage(page, trigger, 'Deutsch');
    const message = banner(page).getByRole('alert');
    await expect(message).toBeVisible();
    return { trigger, message };
  }

  test('Choosing the language again after a dropped connection', async ({
    page,
  }) => {
    const { trigger, message } = await failToLoadGerman(page);

    await chooseLanguage(page, trigger, 'Deutsch');

    await expect(page.getByText('Sprache', { exact: true })).toBeVisible();
    await expect(message).toHaveCount(0);
  });

  test('Closing the message', async ({ page }) => {
    const { trigger, message } = await failToLoadGerman(page);

    await message.getByRole('button', { name: 'Close' }).click();

    await expect(message).toHaveCount(0);
    await expect(trigger).toContainText('English');
    await expect(trigger).toBeFocused();
  });
});
