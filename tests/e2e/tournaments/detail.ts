import { expect, type Page } from '@playwright/test';

import { bodyRows, listTable, rowFor } from './overview';

export * from './overview';

// The backend call behind the tournament on the detail page, for the states the seed can't produce
// (docs/standards/testing-standard.md).
export const TOURNAMENT_API = '**/rest/v1/tournaments?*';

// Opens a tournament from the overview on screen. The months tell apart the
// editions of one name.
export async function openFromOverview(
  page: Page,
  name: string,
  months: string,
) {
  await rowFor(page, name, months)
    .getByRole('link', { name, exact: true })
    .click();
  await expect(tournamentHeading(page, name)).toBeVisible();
}

export function tournamentHeading(page: Page, name: string) {
  return page.getByRole('heading', { level: 1, name, exact: true });
}

// What the page says beside a label, such as "Date".
export function detail(page: Page, label: string) {
  return page
    .getByRole('term')
    .filter({ hasText: new RegExp(`^${label}$`) })
    .locator('xpath=following-sibling::dd[1]');
}

export function backLink(page: Page, name = 'Back to tournaments') {
  return page.getByRole('link', { name, exact: true });
}

// The backend call behind the results on the detail page.
export const RESULTS_API = '**/rest/v1/tournament_results?*';

// The results as they read, one line per row: "1 Pieter de Vries NL 100", with the
// country code read from the flag.
export async function shownResults(page: Page) {
  await expect(bodyRows(page).first()).toBeVisible();
  return bodyRows(page).evaluateAll((rows) =>
    rows.map((row) =>
      [...row.querySelectorAll('td')]
        .map(
          (cell) =>
            cell.querySelector('img')?.getAttribute('data-country') ??
            cell.textContent,
        )
        .join(' '),
    ),
  );
}

// The table sits in a container that scrolls sideways, so a column it cuts off
// doesn't make the page overflow.
export async function expectTableFitsItsContainer(page: Page) {
  const { scrollWidth, clientWidth } = await listTable(page).evaluate(
    ({ parentElement }) => ({
      scrollWidth: parentElement?.scrollWidth ?? Infinity,
      clientWidth: parentElement?.clientWidth ?? 0,
    }),
  );
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

// Whether each heading reads on one line: a column too narrow for its heading breaks
// the word in two, which its text doesn't show.
export async function expectHeadingsOnOneLine(page: Page) {
  const lines = await listTable(page)
    .getByRole('columnheader')
    .evaluateAll((headings) =>
      headings.map((heading) => {
        const range = document.createRange();
        range.selectNodeContents(heading);
        const tops = Array.from(range.getClientRects(), ({ top }) => top);
        return [heading.textContent, new Set(tops).size];
      }),
    );
  expect(lines.filter(([, count]) => count !== 1)).toEqual([]);
}
