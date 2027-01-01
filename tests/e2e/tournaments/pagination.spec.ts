import { banner, boxOf } from '../app/shell';
import { expect, test, type Page } from '../fixtures';

import {
  DESKTOP,
  PHONE,
  bodyRows,
  chooseFilter,
  columnHeader,
  filterAnnouncement,
  filtersButton,
  listTable,
  openOverview,
  pageChangeAnnouncement,
  pagination,
  sortButton,
  summary,
  useUiLanguage,
} from './overview';

test.use({ viewport: DESKTOP });

test.beforeEach(async ({ page }) => {
  await useUiLanguage(page, 'en');
});

function nextPage(page: Page) {
  return pagination(page).getByRole('link', { name: 'Next' });
}

test.describe('Tournament overview is paginated with a fixed page size', () => {
  test('Going to the next page of tournaments', async ({ page }) => {
    await openOverview(page);
    await expect(summary(page)).toHaveText('Showing 1–25 of 30');
    await expect(bodyRows(page)).toHaveCount(25);

    await nextPage(page).click();

    await expect(summary(page)).toHaveText('Showing 26–30 of 30');
    await expect(bodyRows(page)).toHaveCount(5);
  });

  test('Tournaments that fit on one page', async ({ page }) => {
    await openOverview(page);
    await expect(pagination(page)).toBeVisible();

    await chooseFilter(page, 'Country', 'Hungary');

    await expect(summary(page)).toHaveText('Showing 1–3 of 3');
    await expect(pagination(page)).toHaveCount(0);
  });
});

test.describe('Changing the tournament view returns to the first page', () => {
  const viewChanges = [
    {
      change: 'sorts by the other column',
      act: (page: Page) => sortButton(page, 'Name').click(),
      expected: 'Showing 1–25 of 30',
    },
    {
      change: 'reverses the sort direction',
      act: (page: Page) => sortButton(page, 'Date').click(),
      expected: 'Showing 1–25 of 30',
    },
    {
      change: 'applies a filter',
      act: (page: Page) => chooseFilter(page, 'Country', 'Czechia'),
      expected: 'Showing 1–8 of 8',
    },
  ];

  for (const { change, act, expected } of viewChanges) {
    test(`Tournament view change resets the page: ${change}`, async ({
      page,
    }) => {
      await openOverview(page, 'page=2');
      await expect(summary(page)).toHaveText('Showing 26–30 of 30');

      await act(page);

      await expect(summary(page)).toHaveText(expected);
      await expect(page).not.toHaveURL(/[?&]page=/);
    });
  }
});

test.describe('Tournament view changes keep the visitor oriented', () => {
  test('Filtering tournaments announces the result', async ({ page }) => {
    await openOverview(page);

    await chooseFilter(page, 'Country', 'Hungary');

    await expect(filtersButton(page)).toBeFocused();
    await expect(filterAnnouncement(page)).toHaveText('Showing 1–3 of 3');
  });

  test('Changing the page of tournaments', async ({ page }) => {
    await openOverview(page, '', PHONE);
    await nextPage(page).scrollIntoViewIfNeeded();
    await expect(columnHeader(page, 'Name')).not.toBeInViewport();

    await nextPage(page).click();

    await expect(summary(page)).toHaveText('Showing 26–30 of 30');
    await expect(columnHeader(page, 'Name')).toBeInViewport();
    // In view means below the sticky top nav, not behind it.
    const nav = await boxOf(banner(page));
    const header = await boxOf(columnHeader(page, 'Name'));
    expect(header.y).toBeGreaterThanOrEqual(nav.y + nav.height - 1);
    await expect(listTable(page).locator('caption')).toBeFocused();
    await expect(pageChangeAnnouncement(page)).toHaveText(
      'Showing 26–30 of 30',
    );
  });
});
