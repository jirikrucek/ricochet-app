import { boxOf } from '../app/shell';
import { expect, test } from '../fixtures';

import {
  DESKTOP,
  PLAYERS_API,
  SMALL_PHONE,
  columnHeader,
  expectNoHorizontalOverflow,
  expectPlayersListed,
  fulfillPlayers,
  openOverview,
  playersTable,
  rowFor,
  sortButton,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

test.describe('Player overview lists every player in a table', () => {
  test('Players shown with surname, first name, and nationality', async ({
    page,
  }) => {
    await openOverview(page, 'nationality=CZ');

    const table = playersTable(page);
    await expect(table.getByRole('columnheader')).toHaveText([
      'Rank',
      'Surname',
      'First name',
      'Nationality',
      'Points',
    ]);
    const row = rowFor(page, 'Nováková', 'Jana');
    await expect(row).toHaveCount(1);
    await expect(row.getByRole('cell').first()).toHaveText('1');
    await expect(row.getByRole('cell').last()).toHaveText('180');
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
      'Rank',
      'Surname',
      'Nationality',
      'Points',
    ]);
    await expectNoHorizontalOverflow(page);

    // Polish has the longest heading of a narrow column, and it stays in its column.
    await useUiLanguage(page, 'pl');
    await openOverview(page);
    await expectPlayersListed(page);
    for (const column of ['Ranking', 'Nazwisko', 'Punkty']) {
      const header = await boxOf(columnHeader(page, column));
      const button = await boxOf(sortButton(page, column));
      expect(button.x).toBeGreaterThanOrEqual(header.x);
      expect(button.x + button.width).toBeLessThanOrEqual(
        header.x + header.width,
      );
    }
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
          rank: 1000,
          points: 10000,
        },
      ]),
    );

    await openOverview(page, '', SMALL_PHONE);

    await expectPlayersListed(page);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('Names share one column on a narrow screen', () => {
  test('First name shown below the surname', async ({ page }) => {
    await openOverview(page, 'nationality=CZ', SMALL_PHONE);

    await expect(
      playersTable(page).getByRole('columnheader', { name: 'First name' }),
    ).toHaveCount(0);
    const cell = page.getByRole('cell', { name: 'Nováková Jana', exact: true });
    // innerText breaks the line where the page does.
    await expect(cell).toBeVisible();
    expect(await cell.innerText()).toBe('Nováková\nJana');
  });
});
