import { expect, test, type Request, type SentryCarrier } from '../fixtures';
import { DESKTOP } from './shell';

// The page fails to render because the browser's media query API throws, which
// the navigation bar reads while it renders. The seed can't produce a render
// error (docs/standards/testing-standard.md).
const RENDER_FAILURE = 'E2E render failure';

test.use({ locale: 'cs-CZ' });

test.describe('A page that fails to render shows a translated fallback', () => {
  test('A render error shows the fallback and is reported', async ({
    page,
    allowConsoleErrors,
    allowSentryReports,
  }) => {
    allowConsoleErrors(new RegExp(RENDER_FAILURE));
    allowSentryReports(new RegExp(RENDER_FAILURE));
    const envelopes: Request[] = [];
    await page.route('**/api/1/envelope/**', (route) => {
      envelopes.push(route.request());
      return route.fulfill({ status: 200, body: '{}' });
    });
    await page.addInitScript((message) => {
      window.matchMedia = () => {
        throw new Error(message);
      };
    }, RENDER_FAILURE);

    await page.setViewportSize(DESKTOP);
    await page.goto('/players');

    await expect(
      page.getByRole('heading', { name: 'Něco se pokazilo' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Obnovit stránku' }),
    ).toBeVisible();

    // Everything the SDK buffered has been sent when the flush resolves.
    await page.evaluate(async () => {
      const carrier = (window as { __SENTRY__?: SentryCarrier }).__SENTRY__;
      await carrier?.[carrier.version]?.defaultCurrentScope
        ?.getClient()
        ?.flush(5_000);
    });
    const reports = envelopes.filter((request) =>
      (request.postData() ?? '').includes(`"value":"${RENDER_FAILURE}"`),
    );
    expect(reports).toHaveLength(1);
  });
});
