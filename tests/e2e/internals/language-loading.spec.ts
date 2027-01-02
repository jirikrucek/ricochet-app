// An internals test (docs/standards/testing-standard.md): it checks how the app
// loads each language's texts from a file of its own (#805). No spec scenario
// states it: which files a page requests, and when, fails test 2 of the Triage
// Guide's Scenario tests, "A user perceives it". Only a browser running the
// built app shows the files it requests and what is on screen until they arrive.

import { expect, test } from '../fixtures';
import { banner } from '../app/shell';

// The bundler names a language's file after its file in src/locales/.
const LANGUAGE_FILE = /\/assets\/(?:en|cs|de|pl|nl|hu)-[\w-]+\.js$/;
const CZECH_FILE = /\/assets\/cs-[\w-]+\.js$/;

test.describe('Language loading', () => {
  test('An English page load requests no language file', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (request) => {
      if (LANGUAGE_FILE.test(request.url())) requests.push(request.url());
    });

    await page.goto('/');
    await expect(banner(page)).toBeVisible();
    await page.waitForLoadState('networkidle');

    expect(requests).toEqual([]);
  });
});

test.describe('Language loading in a Czech browser', () => {
  test.use({ locale: 'cs-CZ' });

  test('The page stays empty until the Czech texts arrive', async ({
    page,
  }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(CZECH_FILE, async (route) => {
      await held;
      await route.continue();
    });

    const requested = page.waitForRequest(CZECH_FILE);
    await page.goto('/', { waitUntil: 'commit' });
    await requested;
    // Two frames, so a page that renders without waiting has painted by now.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await expect(page.locator('#root')).toBeEmpty();

    release();
    await expect(
      page.getByRole('heading', { name: 'Aplikace Ricochet' }),
    ).toBeVisible();
  });

  test('The page shows English when the Czech texts fail to load, and Czech once picked', async ({
    page,
    allowConsoleErrors,
    allowSentryReports,
  }) => {
    allowConsoleErrors(/net::ERR_FAILED.*\/assets\/cs-[\w-]+\.js/);
    allowSentryReports(/"failure":"chunk-load"/);
    await page.route(CZECH_FILE, (route) => route.abort(), { times: 1 });

    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: 'Ricochet App' }),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.locator('#language-trigger').click();
    await page.getByRole('option', { name: 'Čeština' }).click();

    await expect(
      page.getByRole('heading', { name: 'Aplikace Ricochet' }),
    ).toBeVisible();
  });
});
