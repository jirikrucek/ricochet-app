import { expect, test, type Page } from '../fixtures';

import {
  DESKTOP,
  NATIONALITIES_API,
  PLAYERS_API,
  expectPlayersListed,
  fulfillPlayers,
  openOverview,
  playersTable,
} from './overview';

// The seed can't produce these states, so these tests intercept the requests
// behind the overview (docs/standards/testing-standard.md).

test.use({ viewport: DESKTOP });

// The browser logs each failed request as a console error.
const FAILED_PLAYERS_REQUEST =
  /status of 500 .*\/rest\/v1\/rpc\/players_sorted/;

// The shared query cache reports the failed query to Sentry, with its key.
const FAILED_PLAYERS_QUERY = /"queryKey":\["players_sorted"/;

// Neither the query nor postgrest-js retries a 500 (src/lib/queryClient.ts), so
// the error state shows within the default expect timeout. A retry layer
// coming back, about 7 s of backoff, fails these tests.
function failPlayersRequests(page: Page) {
  return page.route(PLAYERS_API, (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Internal Server Error' }),
    }),
  );
}

test.describe('Player overview shows loading, error, and empty states', () => {
  test('Loading', async ({ page }) => {
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(PLAYERS_API, async (route) => {
      await held;
      await route.fallback();
    });

    await openOverview(page);

    await expect(
      page.getByRole('status', { name: 'Loading players' }),
    ).toBeVisible();
    await expect(playersTable(page)).toHaveCount(0);
    release();
    await expectPlayersListed(page);
  });

  test('Fetching fails', async ({
    page,
    allowConsoleErrors,
    allowSentryReports,
  }) => {
    allowConsoleErrors(FAILED_PLAYERS_REQUEST);
    allowSentryReports(FAILED_PLAYERS_QUERY);
    await failPlayersRequests(page);

    await openOverview(page);

    const alert = page.getByRole('alert');
    await expect(alert).toContainText("Players couldn't be loaded.");
    await expect(alert.getByRole('button', { name: 'Retry' })).toBeVisible();
  });

  test('Retry after a failure', async ({
    page,
    allowConsoleErrors,
    allowSentryReports,
  }) => {
    allowConsoleErrors(FAILED_PLAYERS_REQUEST);
    allowSentryReports(FAILED_PLAYERS_QUERY);
    await failPlayersRequests(page);
    await openOverview(page);
    const retry = page
      .getByRole('alert')
      .getByRole('button', { name: 'Retry' });
    await expect(retry).toBeVisible();

    await page.unroute(PLAYERS_API);
    await retry.click();

    await expectPlayersListed(page);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('No players exist', async ({ page }) => {
    await page.route(PLAYERS_API, (route) => fulfillPlayers(route, []));
    await page.route(NATIONALITIES_API, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '[]',
      }),
    );

    await openOverview(page);

    await expect(page.getByText('No players yet')).toBeVisible();
    await expect(playersTable(page)).toHaveCount(0);
    await expect(
      page.getByRole('navigation', { name: 'Pagination' }),
    ).toHaveCount(0);
    await expect(page.getByText(/^Showing /)).toHaveCount(0);
  });
});
