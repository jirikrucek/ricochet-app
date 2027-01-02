import { expect, test } from '../fixtures';

import {
  DESKTOP,
  chooseFilter,
  openOverview,
  rowFor,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

test.beforeEach(async ({ page }) => {
  await useUiLanguage(page, 'en');
});

// Checks a player on the shown page. The tests filter by nationality, so the page shows
// every player with that nationality.
async function expectRanking(
  page: import('@playwright/test').Page,
  surname: string,
  firstName: string,
  { rank, points }: { rank: string; points: string },
) {
  const cells = rowFor(page, surname, firstName).getByRole('cell');
  await expect(cells.first()).toHaveAccessibleName(rank);
  await expect(cells.last()).toHaveText(points);
}

test.describe('Points come from recent tournaments', () => {
  test('Points of several tournaments are added up', async ({ page }) => {
    // 80 points from Amber Open 2026 and 100 from Amber Open 2025.
    await openOverview(page, 'nationality=CZ');

    await expectRanking(page, 'Nováková', 'Jana', { rank: '1', points: '180' });
  });

  test('Tournament more than three years ago adds no points', async ({
    page,
  }) => {
    // The only result is from Amber Open, which started on 2025-09-13.
    await openOverview(page, 'nationality=FR', undefined, '2028-09-14');

    await expectRanking(page, 'Moreau', 'Hugo', {
      rank: 'No rank',
      points: '0',
    });
  });

  test('Only the two latest tournaments of a series count', async ({
    page,
  }) => {
    // 100, 25 and 20 points from the series in 2024, 2025 and 2026.
    await openOverview(page, 'nationality=CZ');

    await expectRanking(page, 'Novák', 'Jan', { rank: '7', points: '45' });
  });

  test('Differently named tournaments of one series count together', async ({
    page,
  }) => {
    // The only result is from Willow Open 2024, before Willow Open 2025 and Willow
    // Ricochet Open 2026.
    await openOverview(page, 'nationality=HU');

    await expectRanking(page, 'Szabó', 'Petra', {
      rank: 'No rank',
      points: '0',
    });
  });

  test('Missing the latest tournament brings no older one back', async ({
    page,
  }) => {
    // 80 and 30 points from the series in 2024 and 2025, and none in 2026.
    await openOverview(page, 'nationality=NL');

    await expectRanking(page, 'Bakker', 'Anna', { rank: '9', points: '30' });
  });

  test('Started tournament without results changes no points', async ({
    page,
  }) => {
    // Willow Open 2026 starts on 2026-10-10, so it counts as started the day after.
    await openOverview(page, 'nationality=CZ', undefined, '2026-10-11');

    await expectRanking(page, 'Novák', 'Jan', { rank: '7', points: '45' });
  });
});

test.describe('Players are ranked by points', () => {
  test('Most points rank first', async ({ page }) => {
    await openOverview(page, 'nationality=CZ');

    await expectRanking(page, 'Nováková', 'Jana', { rank: '1', points: '180' });
  });

  test('Equal points share a rank', async ({ page }) => {
    await openOverview(page, 'nationality=FR');
    await expectRanking(page, 'Moreau', 'Hugo', { rank: '3', points: '80' });

    await openOverview(page, 'nationality=GB');
    await expectRanking(page, 'Hughes', 'Arthur', { rank: '3', points: '80' });

    await openOverview(page, 'nationality=CZ');
    await expectRanking(page, 'Kovář jr.', 'Tomáš', {
      rank: '5',
      points: '65',
    });
  });

  test('Player without a counted result has no rank', async ({ page }) => {
    await openOverview(page, 'nationality=CZ');

    await expectRanking(page, 'Kovář', 'Tomáš', {
      rank: 'No rank',
      points: '0',
    });
  });

  test('Filters keep the rank', async ({ page }) => {
    await openOverview(page);

    await chooseFilter(page, 'Nationality', 'France');

    await expectRanking(page, 'Moreau', 'Hugo', { rank: '3', points: '80' });
  });
});
