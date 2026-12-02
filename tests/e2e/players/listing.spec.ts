import { expect, test } from '../fixtures';

import {
  DESKTOP,
  PLAYERS_API,
  SMALL_PHONE,
  bodyRows,
  expectNoHorizontalOverflow,
  expectPlayersListed,
  fulfillPlayers,
  localSupabase,
  openOverview,
  playersTable,
  rowFor,
} from './overview';

// PostgREST's answer to a write the grants refuse: Postgres code 42501
// (insufficient privilege), as HTTP 401 for the anonymous role.
const INSUFFICIENT_PRIVILEGE = '42501';
const REFUSED_STATUS = 401;
// An id no player has, so an update or delete aimed at it changes nothing.
const NO_PLAYER_ID = -1;

test.use({ viewport: DESKTOP });

test.describe('Player overview lists every player in a table', () => {
  test('Players shown with surname, first name, and nationality', async ({
    page,
  }) => {
    await openOverview(page, 'nationality=CZ');

    const table = playersTable(page);
    await expect(table.getByRole('columnheader')).toHaveText([
      'Surname',
      'First name',
      'Nationality',
    ]);
    const row = rowFor(page, 'Nováková', 'Jana');
    await expect(row).toHaveCount(1);
    await expect(row.locator('img')).toHaveAttribute('data-country', 'CZ');
  });

  test('Surname shown with its prefix and suffix', async ({ page }) => {
    await openOverview(page, 'nationality=NL');
    await expect(rowFor(page, 'de Vries', 'Pieter')).toHaveCount(1);

    await openOverview(page, 'nationality=CZ');
    await expect(rowFor(page, 'Kovář jr.', 'Tomáš')).toHaveCount(1);
  });

  test('Table kept on a phone', async ({ page }) => {
    await openOverview(page, '', SMALL_PHONE);

    await expectPlayersListed(page);
    await expect(playersTable(page)).toBeVisible();
    await expect(playersTable(page).getByRole('columnheader')).toHaveText([
      'Surname',
      'First name',
      'Nationality',
    ]);
    await expectNoHorizontalOverflow(page);
  });

  test('Table kept on a phone with a long unbroken name', async ({ page }) => {
    // The seed has no names this long, so intercept the players request
    // (docs/standards/testing-standard.md).
    await page.route(PLAYERS_API, (route) =>
      fulfillPlayers(route, [
        {
          id: 1,
          first_name: 'Maximiliánovič'.repeat(3),
          surname_prefix: 'van der',
          surname: 'Wolfeschlegelsteinhausenbergerdorff'.repeat(2),
          surname_suffix: 'Jr.',
          nationality: 'CZ',
          sex: 'male',
        },
      ]),
    );

    await openOverview(page, '', SMALL_PHONE);

    await expectPlayersListed(page);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('Player data is public and read-only', () => {
  test('Anonymous visitor reads players', async ({ page }) => {
    await openOverview(page);

    await expectPlayersListed(page);
    expect(await bodyRows(page).count()).toBeGreaterThan(0);
    const authKeys = await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => key.includes('auth-token')),
    );
    expect(authKeys).toEqual([]);
  });

  test('Visitor cannot change player data', async ({ request }) => {
    const { playersUrl, headers } = localSupabase();
    // The total comes from Content-Range, so it counts every player, not the
    // ones on page 1.
    const countPlayers = async () => {
      const response = await request.get(`${playersUrl}?select=id&limit=1`, {
        headers: { ...headers, Prefer: 'count=exact' },
      });
      return response.headers()['content-range'];
    };
    const before = await countPlayers();
    expect(before, 'the seed has players').toMatch(/^0-0\/\d+$/);

    // The update and delete match no player, so they change nothing
    // even if the grants regress; a revoked privilege is refused before any
    // row is looked up.
    const insert = await request.post(playersUrl, {
      headers,
      data: {
        first_name: 'Intruder',
        surname: 'Aaron',
        nationality: 'CZ',
        sex: 'male',
      },
    });
    const update = await request.patch(`${playersUrl}?id=eq.${NO_PLAYER_ID}`, {
      headers,
      data: { surname: 'Aaaaa' },
    });
    const remove = await request.delete(`${playersUrl}?id=eq.${NO_PLAYER_ID}`, {
      headers,
    });

    for (const [write, response] of [
      ['insert', insert],
      ['update', update],
      ['delete', remove],
    ] as const) {
      expect(response.status(), write).toBe(REFUSED_STATUS);
      expect(await response.json()).toMatchObject({
        code: INSUFFICIENT_PRIVILEGE,
      });
    }
    expect(await countPlayers()).toBe(before);
  });
});
