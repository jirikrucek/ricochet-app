import { expect, test } from '../fixtures';

import {
  DESKTOP,
  RESULTS_API,
  SMALL_PHONE,
  bodyRows,
  detail,
  expectNoHorizontalOverflow,
  expectTableFitsItsContainer,
  listTable,
  openFromOverview,
  openOverview,
  shownResults,
} from './detail';

const amberOpen2026 = [
  '1 Pieter de Vries NL 100',
  '2 Jana Nováková CZ 80',
  '3 Tomáš Kovář jr. CZ 65',
  '4 Anna Szabó HU 50',
  '5 Lukas Wagner DE 40',
];

test.use({ viewport: DESKTOP });

test.describe('Tournament detail page shows the tournament results', () => {
  test('Results listed from the winner down', async ({ page }) => {
    await openOverview(page);

    await openFromOverview(page, 'Amber Open', 'September 2026');

    await expect(listTable(page).getByRole('columnheader')).toHaveText([
      'Place',
      'Player',
      'Nationality',
      'Points',
    ]);
    await expect(
      page.getByRole('table', { name: 'Results', exact: true }),
    ).toBeVisible();
    expect(await shownResults(page)).toEqual(amberOpen2026);
  });

  test('Results of another edition of a tournament', async ({ page }) => {
    await openOverview(page);

    await openFromOverview(page, 'Amber Open', 'September 2025');

    expect(await shownResults(page)).toEqual([
      '1 Jana Nováková CZ 100',
      '2 Hugo Moreau FR 80',
    ]);
  });
});

test.describe('Tournament results fit a phone', () => {
  test('Tournament results on a phone', async ({ page }) => {
    await openOverview(page, '', SMALL_PHONE);

    await openFromOverview(page, 'Amber Open', 'September 2026');

    expect(await shownResults(page)).toEqual(amberOpen2026);
    await expectNoHorizontalOverflow(page);
    await expectTableFitsItsContainer(page);
  });

  test('Tournament results on a phone with a long unbroken name', async ({
    page,
  }) => {
    const firstName = 'Maximilian'.repeat(5);
    const surname = 'Hauptmann'.repeat(5);
    // The seed has no name this long.
    await page.route(RESULTS_API, async (route) => {
      const response = await route.fetch();
      const [winner, ...others] = (await response.json()) as {
        player: object;
      }[];
      const player = { ...winner?.player, first_name: firstName, surname };
      await route.fulfill({
        response,
        json: [{ ...winner, player }, ...others],
      });
    });
    await openOverview(page, '', SMALL_PHONE);

    await openFromOverview(page, 'Amber Open', 'September 2026');

    await expect(bodyRows(page).first()).toContainText(firstName);
    await expect(bodyRows(page).first()).toContainText(surname);
    await expectNoHorizontalOverflow(page);
    await expectTableFitsItsContainer(page);
  });
});

test.describe('Tournament results show nationality as a flag', () => {
  test("Tooltip shows a player's nationality", async ({ page }) => {
    await openOverview(page);
    await openFromOverview(page, 'Amber Open', 'September 2026');
    const flag = bodyRows(page)
      .filter({ hasText: 'Anna Szabó' })
      .getByRole('img', { name: 'Hungary', exact: true });
    const tooltip = page.getByRole('tooltip');

    await flag.hover();
    await expect(tooltip).toHaveText('Hungary');

    await page.mouse.move(0, 0);
    await expect(tooltip).toBeHidden();
    // The tooltip opens for focus from the keyboard, so Tab here from the flag above.
    await bodyRows(page)
      .filter({ hasText: 'Tomáš Kovář jr.' })
      .getByRole('img')
      .focus();
    await page.keyboard.press('Tab');
    await expect(flag).toBeFocused();
    await expect(tooltip).toHaveText('Hungary');
  });
});

test.describe('Tournament without results says so', () => {
  test('Tournament without results', async ({ page }) => {
    await openOverview(page);

    await openFromOverview(page, 'Aspen Open', 'December 2025');

    const message = page.getByText('No results yet', { exact: true });
    await expect(message).toBeVisible();
    await expect(listTable(page)).toHaveCount(0);
    const country = await detail(page, 'Country').boundingBox();
    const shown = await message.boundingBox();
    expect(shown?.y).toBeGreaterThan(country?.y ?? Infinity);
  });
});
