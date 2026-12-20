// An internals test (docs/standards/testing-standard.md): it checks that a
// route's code loads only when a visitor shows intent to open it, guarding
// `autoCodeSplitting` in vite.config.ts and `defaultPreload` in
// src/lib/routerOptions.ts (#479). No spec scenario states it: which scripts
// a page requests fails test 2 of the Triage Guide's Scenario tests, "A user
// perceives it". Only a browser shows which chunks a page requests and when.

import { expect, test } from '../fixtures';
import { DESKTOP, banner, openAt } from '../app/shell';

// The bundler names a route's chunk after its folder under src/routes/.
const PLAYERS_CHUNK = /\/assets\/players-[\w-]+\.js$/;

test.describe('Route code preload', () => {
  test('A route loads its code on link intent, not on page load', async ({
    page,
  }) => {
    const chunkRequests: string[] = [];
    page.on('request', (request) => {
      if (PLAYERS_CHUNK.test(request.url())) {
        chunkRequests.push(request.url());
      }
    });

    await openAt(page, DESKTOP, '/');
    // Once the page stops requesting, it has fetched all it loads unprompted.
    // Nothing on `/` keeps a connection open, so the network does settle.
    await page.waitForLoadState('networkidle');
    expect(chunkRequests).toEqual([]);

    // A preload starts within milliseconds of the hover, so a short timeout
    // fails fast when it doesn't.
    const playersChunk = page.waitForRequest(PLAYERS_CHUNK, { timeout: 5_000 });
    await banner(page)
      .getByRole('navigation')
      .getByRole('link', { name: 'Players' })
      .hover();
    await playersChunk;

    expect(page.url()).not.toContain('/players');
  });
});
