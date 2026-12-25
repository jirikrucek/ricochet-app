// Browser storage keys, cross-tab writes, keyboard focus and intercepted Sentry
// requests are implementation details outside the visitor scenarios (Testing
// Standard).
import {
  chooseGerman,
  cookiePrompt,
  footerPolicyLink,
  openPolicy,
} from '../app/cookies';
import { expect, test, type Page } from '../fixtures';

async function browserState(page: Page) {
  return page.evaluate(() => ({
    cookies: document.cookie,
    local: { ...localStorage },
    session: { ...sessionStorage },
  }));
}

// The record Sentry gets of each page load, with the address it infers.
async function visitRecord(page: Page) {
  const request = await page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === '/api/1/envelope/' &&
      Boolean(request.postData()?.includes('{"type":"session"}')),
  );
  return request.postData();
}

for (const choice of ['Accept', 'Decline']) {
  test(`Technical reporting and storage across ${choice}`, async ({
    page,
    context,
  }) => {
    const firstVisit = visitRecord(page);
    await page.goto('/');
    expect(await firstVisit).toContain('"ip_address":"{{auto}}"');
    expect(await browserState(page)).toEqual({
      cookies: '',
      local: {},
      session: {},
    });
    await cookiePrompt(page).getByRole('button', { name: choice }).click();
    const nextVisit = visitRecord(page);
    await page.reload();
    expect(await nextVisit).toContain('"ip_address":"{{auto}}"');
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

test('A choice in the prompt moves focus to the page content', async ({
  page,
}) => {
  await page.goto('/');
  await cookiePrompt(page)
    .getByRole('button', { name: 'Decline' })
    .press('Enter');
  await expect(cookiePrompt(page)).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
});

test('A choice in the policy the prompt opened moves focus to the page content', async ({
  page,
}) => {
  await page.goto('/');
  const policy = await openPolicy(
    page,
    cookiePrompt(page).getByRole('button', { name: 'Cookie policy' }),
  );
  await policy.getByRole('button', { name: 'Accept' }).press('Enter');
  await expect(policy).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
});

test('A second tab cannot restore a withdrawn preference', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await cookiePrompt(page).getByRole('button', { name: 'Accept' }).click();
  const other = await context.newPage();
  await other.goto('/');
  const otherPolicy = await openPolicy(other, footerPolicyLink(other));
  await expect(otherPolicy).toContainText('You accepted personalization.');
  const policy = await openPolicy(page, footerPolicyLink(page));
  await policy.getByRole('button', { name: 'Decline' }).click();
  await expect(otherPolicy).toContainText('You declined personalization.');
  await other.keyboard.press('Escape');
  await chooseGerman(other);
  expect((await browserState(other)).local).toEqual({
    personalization: 'declined',
  });
});

test('Blocked storage shows a page-only withdrawal warning', async ({
  page,
}) => {
  await page.goto('/');
  await cookiePrompt(page).getByRole('button', { name: 'Accept' }).click();
  let policy = await openPolicy(page, footerPolicyLink(page));
  await page.evaluate(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Denied', 'SecurityError');
      },
    });
  });
  await policy.getByRole('button', { name: 'Decline' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Old settings may return' }),
  ).toBeVisible();
  await page.reload();
  await expect(cookiePrompt(page)).toHaveCount(0);
  policy = await openPolicy(page, footerPolicyLink(page));
  await expect(policy).toContainText('You accepted personalization.');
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
