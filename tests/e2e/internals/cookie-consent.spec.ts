// Browser storage keys, cross-tab writes and intercepted Sentry requests are
// implementation details outside the visitor scenarios (Testing Standard).
import { expect, test, type Page } from '../fixtures';

async function browserState(page: Page) {
  return page.evaluate(() => ({
    cookies: document.cookie,
    local: { ...localStorage },
    session: { ...sessionStorage },
  }));
}

for (const choice of ['Accept', 'Decline']) {
  test(`Technical reporting and storage across ${choice}`, async ({
    page,
    context,
  }) => {
    const report = () =>
      page.waitForRequest(
        (request) => new URL(request.url()).pathname === '/api/1/envelope/',
      );
    const firstReport = report();
    await page.goto('/');
    await firstReport;
    expect(await browserState(page)).toEqual({
      cookies: '',
      local: {},
      session: {},
    });
    await page
      .getByRole('region', { name: 'Personalization' })
      .getByRole('button', { name: choice })
      .click();
    const nextReport = report();
    await page.reload();
    await nextReport;
    const local =
      choice === 'Accept'
        ? { personalization: 'accepted', i18nextLng: 'en' }
        : { personalization: 'declined' };
    expect(await browserState(page)).toEqual({
      cookies: '',
      local,
      session: {},
    });
    expect(await context.cookies()).toEqual([]);
  });
}

test('A second tab cannot restore a withdrawn preference', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page
    .getByRole('region', { name: 'Personalization' })
    .getByRole('button', { name: 'Accept' })
    .click();
  const other = await context.newPage();
  await other.goto('/');
  await other
    .getByRole('contentinfo')
    .getByRole('button', { name: 'Cookie policy' })
    .click();
  await expect(other.getByRole('dialog')).toContainText(
    'You accepted personalization.',
  );
  await page
    .getByRole('contentinfo')
    .getByRole('button', { name: 'Cookie policy' })
    .click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Decline' })
    .click();
  await expect(other.getByRole('dialog')).toContainText(
    'You declined personalization.',
  );
  await other.keyboard.press('Escape');
  await other.locator('#language-trigger').click();
  await other.getByRole('option', { name: 'Deutsch' }).click();
  await expect(other.locator('html')).toHaveAttribute('lang', 'de');
  expect((await browserState(other)).local).toEqual({
    personalization: 'declined',
  });
});

test('Blocked storage shows a page-only withdrawal warning', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('region', { name: 'Personalization' })
    .getByRole('button', { name: 'Accept' })
    .click();
  await page
    .getByRole('contentinfo')
    .getByRole('button', { name: 'Cookie policy' })
    .click();
  await page.evaluate(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Denied', 'SecurityError');
      },
    });
  });
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Decline' })
    .click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Old settings may return' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Personalization' }),
  ).toHaveCount(0);
  await page
    .getByRole('contentinfo')
    .getByRole('button', { name: 'Cookie policy' })
    .click();
  const policy = page.getByRole('dialog');
  await expect(policy).toContainText('You accepted personalization.');
  await expect(policy).not.toHaveAttribute('data-starting-style', '');
  await expect(policy).toHaveCSS('opacity', '1');
});

test('A route that fails to load leaves only the reload marker', async ({
  page,
  allowConsoleErrors,
  allowSentryReports,
}) => {
  allowConsoleErrors(/\/assets\/players-[\w-]+\.js/);
  allowSentryReports(/"failure":"chunk-load"/);
  await page.route(/\/assets\/players-[\w-]+\.js$/, (route) => route.abort(), {
    times: 1,
  });
  await page.goto('/players');
  await expect(page.getByRole('table')).toBeVisible();
  const { cookies, local, session } = await browserState(page);
  expect({ cookies, local }).toEqual({ cookies: '', local: {} });
  expect(Object.keys(session)).toEqual([
    expect.stringMatching(/^tanstack_router_reload:/),
  ]);
});
