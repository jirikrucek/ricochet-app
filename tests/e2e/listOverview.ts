import { expect, type Page, type Route } from '@playwright/test';

// What the E2E tests of every list overview share: its filters panel, its
// pagination and its answers from the backend.

export { DESKTOP, PHONE, expectNoHorizontalOverflow } from './app/shell';

export const SMALL_PHONE = { width: 320, height: 640 };
// A viewport below the 744px tablet breakpoint that is not a phone.
export const BELOW_TABLET = { width: 600, height: 800 };

// The list's table, and the rows of its body.
export function listTable(page: Page) {
  return page.getByRole('table');
}

export function bodyRows(page: Page) {
  return listTable(page).getByRole('rowgroup').nth(1).getByRole('row');
}

export function columnHeader(page: Page, name: string) {
  return listTable(page).getByRole('columnheader', { name, exact: true });
}

export function sortButton(page: Page, column: string) {
  return columnHeader(page, column).getByRole('button', {
    name: column,
    exact: true,
  });
}

// The country codes of the listed rows, read from the flags.
export async function shownCountries(page: Page) {
  await expect(bodyRows(page).first()).toBeVisible();
  return bodyRows(page)
    .locator('img[data-country]')
    .evaluateAll((flags) =>
      flags.map((flag) => flag.getAttribute('data-country')),
    );
}

// Seed a previously accepted choice and its saved language before startup.
export async function useUiLanguage(page: Page, language: string) {
  await page.addInitScript((lng) => {
    localStorage.setItem('personalization', 'accepted');
    localStorage.setItem('i18nextLng', lng);
  }, language);
}

// The one button that opens the filters panel. Its name starts with "Filters"
// and ends with the count of applied filters when there are any.
export function filtersButton(page: Page) {
  return page.getByRole('button', { name: /^Filters/ });
}

export function applyButton(page: Page) {
  return page.getByRole('button', { name: 'Apply', exact: true });
}

// `name` is the button's exact name in another language, or a pattern.
export async function openFiltersPanel(page: Page, name?: string | RegExp) {
  const button = name
    ? page.getByRole('button', { name, exact: typeof name === 'string' })
    : filtersButton(page);
  if ((await button.getAttribute('aria-expanded')) !== 'true') {
    await button.click();
  }
}

// The chips of the applied filters, beside the Filters button.
export function appliedFilters(page: Page) {
  return page.getByRole('list', { name: 'Applied filters' });
}

export function removeFilter(page: Page, name: string) {
  return page.getByRole('link', {
    name: `Remove filter: ${name}`,
    exact: true,
  });
}

export function clearAllFilters(page: Page) {
  return page.getByRole('link', { name: 'Clear all filters', exact: true });
}

// What a screen reader is told about the result of a filter change. The
// loading skeleton is a status region too, so wait for the rows first.
export function filterAnnouncement(page: Page) {
  return page.getByRole('status');
}

// What a screen reader is told after a page change.
export function pageChangeAnnouncement(page: Page) {
  return page.locator('[aria-live="polite"]');
}

// The panel the Filters button opens: a popover or a sheet, both a dialog.
export function filtersPanel(page: Page) {
  return page.getByRole('dialog', { name: 'Filters' });
}

// A select inside the open filters panel.
export function filterSelect(page: Page, label: string) {
  return page.getByRole('combobox', { name: label, exact: true });
}

// Chooses one option in the filters panel and applies it, so a test that
// filters twice applies twice, as it did when each select applied on change.
export async function chooseFilter(page: Page, label: string, option: string) {
  await openFiltersPanel(page);
  await filterSelect(page, label).click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await applyButton(page).click();
}

// Chooses an option in several filters and applies them all with one Apply.
export async function chooseFilters(
  page: Page,
  choices: Record<string, string>,
) {
  await openFiltersPanel(page);
  for (const [label, option] of Object.entries(choices)) {
    await filterSelect(page, label).click();
    await page.getByRole('option', { name: option, exact: true }).click();
  }
  await applyButton(page).click();
}

// Reads what the panel shows for one filter, then puts the panel away again.
export async function expectFilterValue(
  page: Page,
  label: string,
  value: string,
) {
  await openFiltersPanel(page);
  await expect(filterSelect(page, label)).toContainText(value);
  await page.keyboard.press('Escape');
  await expect(filtersPanel(page)).toHaveCount(0);
}

// The visible pagination: the numbered variant from 744px, the compact one
// below. The hidden variant is display:none, so it isn't in the a11y tree.
export function pagination(page: Page) {
  return page.getByRole('navigation', { name: 'Pagination' });
}

// The pagination as it reads, e.g. "Previous 1 2 … 10 Next".
export async function paginationText(page: Page) {
  const items = await pagination(page)
    .locator('li')
    .evaluateAll((lis) =>
      lis.map((li) =>
        li.querySelector('[data-slot="pagination-ellipsis"]')
          ? '…'
          : (li.textContent ?? '').trim(),
      ),
    );
  return items.join(' ');
}

// The visible summary paragraph (the live region repeats it after a page
// change).
export function summary(page: Page) {
  return page
    .getByRole('paragraph')
    .filter({ hasText: /^Showing \d+–\d+ of \d+$/ });
}

// Answers a list request the way PostgREST does: the rows, and the total in
// Content-Range, which supabase-js reads across origins.
export function fulfillRows(route: Route, rows: object[], total = rows.length) {
  const offset = Number(
    new URL(route.request().url()).searchParams.get('offset') ?? 0,
  );
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'Content-Range',
      'Content-Range':
        rows.length === 0
          ? `*/${total}`
          : `${offset}-${offset + rows.length - 1}/${total}`,
    },
    body: JSON.stringify(rows),
  });
}
