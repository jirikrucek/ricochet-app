import { expect, test } from '../fixtures';

import {
  DESKTOP,
  PLAYERS_API,
  SMALL_PHONE,
  expectNoHorizontalOverflow,
  expectPlayersListed,
  fulfillPlayers,
  openOverview,
  playersTable,
  rowFor,
} from './overview';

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
