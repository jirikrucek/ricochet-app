import { expect, test } from '../fixtures';

import {
  DESKTOP,
  bodyRows,
  columnHeader,
  indexOfPlayer,
  openOverview,
  playersAcrossPages,
  shownPlayers,
  sortButton,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

function expectInOrder(indexes: number[]) {
  expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
}

test.beforeEach(async ({ page }) => {
  await useUiLanguage(page, 'en');
});

// The surnames of every player with a rank on the day the helpers ask for, best first.
// Hughes and Moreau share rank 3.
const ranked = [
  'Nováková',
  'de Vries',
  'Hughes',
  'Moreau',
  'Kovář jr.',
  'Szabó',
  'Novák',
  'Wagner',
  'Bakker',
];
// The same from the worst, where Hughes and Moreau still go by surname, A to Z.
const rankedFromWorst = [
  'Bakker',
  'Wagner',
  'Novák',
  'Szabó',
  'Kovář jr.',
  'Hughes',
  'Moreau',
  'de Vries',
  'Nováková',
];

// Retries until the list starts with the surnames: the rows of the previous order stay
// on screen while the new order loads, so a single read can see them.
async function expectFirstSurnames(
  page: import('@playwright/test').Page,
  surnames: readonly string[],
) {
  await expect
    .poll(async () =>
      (await shownPlayers(page))
        .slice(0, surnames.length)
        .map(({ surname }) => surname),
    )
    .toEqual(surnames);
}

// The header shows and announces the direction, and no other header has one.
async function expectSortedBy(
  page: import('@playwright/test').Page,
  column: string,
  direction: 'ascending' | 'descending',
) {
  await expect(columnHeader(page, column)).toHaveAttribute(
    'aria-sort',
    direction,
  );
  await expect(
    sortButton(page, column).locator(`[data-sort-indicator="${direction}"]`),
  ).toBeVisible();
  await expect(page.locator('th[aria-sort]')).toHaveCount(1);
}

test.describe('Players are listed by rank by default', () => {
  test('Default order is by rank', async ({ page }) => {
    await openOverview(page);

    await expectFirstSurnames(page, ranked.slice(0, 3));
    await expectSortedBy(page, 'Rank', 'ascending');
  });

  test('Equal points are ordered by surname', async ({ page }) => {
    await openOverview(page);

    await expectFirstSurnames(page, ranked.slice(0, 4));
  });

  for (const { order, search, first } of [
    { order: 'rank ascending', search: '', first: ranked },
    {
      order: 'rank descending',
      search: 'direction=desc',
      first: rankedFromWorst,
    },
    {
      order: 'points descending',
      search: 'sort=points&direction=desc',
      first: ranked,
    },
    {
      order: 'points ascending',
      search: 'sort=points',
      first: rankedFromWorst,
    },
  ]) {
    test(`Players without a rank come last: ${order}`, async ({ page }) => {
      await openOverview(page, search);

      // Becker is the first of the players without a rank by surname.
      await expectFirstSurnames(page, [...first, 'Becker']);
      await expect(
        bodyRows(page).getByRole('cell', { name: 'No rank', exact: true }),
      ).toHaveCount(25 - first.length);
    });
  }
});

test.describe('Visitor can sort players by surname', () => {
  test('Ascending order by surname', async ({ page }) => {
    await openOverview(page);
    await sortButton(page, 'Surname').click();
    await expect(page).toHaveURL(/[?&]sort=surname/);

    const players = await playersAcrossPages(page, 'sort=surname');

    expectInOrder([
      indexOfPlayer(players, 'Bakker'),
      indexOfPlayer(players, 'Nagy'),
      indexOfPlayer(players, 'Wagner'),
    ]);
  });

  test('Surname prefix is ignored when sorting', async ({ page }) => {
    const players = await playersAcrossPages(page, 'sort=surname');

    expectInOrder([
      indexOfPlayer(players, 'Bakker', 'Anna'),
      indexOfPlayer(players, 'Novák', 'Jan'),
      indexOfPlayer(players, 'de Vries', 'Pieter'),
    ]);
  });

  test('Sorting ignores letter case', async ({ page }) => {
    const players = await playersAcrossPages(page, 'sort=surname');

    expectInOrder([
      indexOfPlayer(players, 'Macbeth'),
      indexOfPlayer(players, 'MacDonald'),
    ]);
  });

  test('Sorting follows the current UI language', async ({ page, context }) => {
    await useUiLanguage(page, 'cs');
    const czech = await playersAcrossPages(page, 'sort=surname');
    expectInOrder([
      indexOfPlayer(czech, 'Horák'),
      indexOfPlayer(czech, 'Chládek'),
    ]);

    const englishPage = await context.newPage();
    await useUiLanguage(englishPage, 'en');
    const english = await playersAcrossPages(englishPage, 'sort=surname');
    expectInOrder([
      indexOfPlayer(english, 'Chládek'),
      indexOfPlayer(english, 'Horák'),
    ]);
  });

  test('Shared surname is ordered by first name', async ({ page }) => {
    const players = await playersAcrossPages(page, 'sort=surname');

    expectInOrder([
      indexOfPlayer(players, 'Szabó', 'Anna'),
      indexOfPlayer(players, 'Szabó', 'Petra'),
    ]);
  });

  test('Same name is ordered by surname suffix', async ({ page }) => {
    const players = await playersAcrossPages(page, 'sort=surname');

    expectInOrder([
      indexOfPlayer(players, 'Kovář', 'Tomáš'),
      indexOfPlayer(players, 'Kovář jr.', 'Tomáš'),
      indexOfPlayer(players, 'Kovář sr.', 'Tomáš'),
    ]);
  });

  test('Descending order reverses every key', async ({ page }) => {
    await openOverview(page, 'sort=surname');
    await sortButton(page, 'Surname').click();
    await expect(page).toHaveURL(/[?&]direction=desc/);

    const players = await playersAcrossPages(
      page,
      'sort=surname&direction=desc',
    );

    expectInOrder([
      indexOfPlayer(players, 'de Vries', 'Pieter'),
      indexOfPlayer(players, 'Kovář jr.', 'Tomáš'),
      indexOfPlayer(players, 'Kovář', 'Tomáš'),
      indexOfPlayer(players, 'Bakker', 'Anna'),
    ]);
  });
});

test.describe('Column headers sort the players and announce the direction', () => {
  for (const { sorted, search, activated, direction, first } of [
    {
      sorted: 'Rank',
      search: '',
      activated: 'Surname',
      direction: 'ascending',
      first: ['Bakker'],
    },
    {
      sorted: 'Rank',
      search: '',
      activated: 'Points',
      direction: 'descending',
      first: ranked,
    },
    {
      sorted: 'Surname',
      search: 'sort=surname',
      activated: 'Rank',
      direction: 'ascending',
      first: ranked,
    },
  ] as const) {
    test(`Sorting by another column: ${sorted} to ${activated}`, async ({
      page,
    }) => {
      await openOverview(page, search);
      await expectSortedBy(page, sorted, 'ascending');

      await sortButton(page, activated).click();

      await expectSortedBy(page, activated, direction);
      await expectFirstSurnames(page, first);
      // The table stays while the new order loads, so a keyboard visitor can go on.
      await expect(sortButton(page, activated)).toBeFocused();
    });
  }

  for (const { column, search, direction, reversed, first } of [
    {
      column: 'Rank',
      search: '',
      direction: 'ascending',
      reversed: 'descending',
      first: rankedFromWorst,
    },
    {
      column: 'Surname',
      search: 'sort=surname',
      direction: 'ascending',
      reversed: 'descending',
      first: ['Zimmermann'],
    },
    {
      column: 'Surname',
      search: 'sort=surname&direction=desc',
      direction: 'descending',
      reversed: 'ascending',
      first: ['Bakker'],
    },
    {
      column: 'Points',
      search: 'sort=points&direction=desc',
      direction: 'descending',
      reversed: 'ascending',
      first: rankedFromWorst,
    },
  ] as const) {
    test(`Reversing the sorted column: ${column} ${direction}`, async ({
      page,
    }) => {
      await openOverview(page, search);
      await expectSortedBy(page, column, direction);

      await sortButton(page, column).click();

      await expectSortedBy(page, column, reversed);
      await expectFirstSurnames(page, first);
    });
  }
});

test.describe('The view is kept in the URL', () => {
  for (const { params, search } of [
    { params: 'an unknown sorted column', search: 'sort=sideways' },
    { params: 'an unknown sort direction', search: 'direction=sideways' },
  ]) {
    test(`Invalid URL values fall back to the defaults: ${params}`, async ({
      page,
    }) => {
      await openOverview(page, search);

      await expectSortedBy(page, 'Rank', 'ascending');
      await expectFirstSurnames(page, ranked);
    });
  }
});
