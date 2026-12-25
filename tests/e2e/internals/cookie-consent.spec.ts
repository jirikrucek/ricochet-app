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
