import { expect, type Page } from '@playwright/test';

import { waitForFonts } from '../app/shell';
import { bodyRows, listTable } from '../listOverview';

export * from '../listOverview';

type Viewport = { width: number; height: number };

export async function openOverview(
  page: Page,
  search = '',
  viewport?: Viewport,
) {
  if (viewport) await page.setViewportSize(viewport);
  await page.goto(`/tournaments${search ? `?${search}` : ''}`);
  await waitForFonts(page);
}

export async function expectTournamentsListed(page: Page) {
  await expect(bodyRows(page).first()).toBeVisible();
}

// The one row with the name and the months, since a tournament can take place
// every year.
export function rowFor(page: Page, name: string, months: string) {
  return bodyRows(page)
    .filter({ has: page.getByRole('cell', { name, exact: true }) })
    .filter({ has: page.getByRole('cell', { name: months, exact: true }) });
}

// Waits until the named rows are in this order, whatever stands between them: the
// rows of the previous view stay on screen while those of a new one load. Each name
// is given as the row reads, such as "Amber Open September 2026".
export async function expectInOrder(page: Page, expected: string[]) {
  await expect
    .poll(async () => {
      const shown = await bodyRows(page).evaluateAll((rows) =>
        rows.map((row) =>
          Array.from(row.querySelectorAll('td'), (cell) =>
            (cell.textContent ?? '').trim().replace(/\s+/g, ' '),
          )
            .join(' ')
            .trim(),
        ),
      );
      return shown.filter((row) => expected.includes(row));
    })
    .toEqual(expected);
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

// The two backend calls behind the overview, for the states the seed can't
// produce (docs/standards/testing-standard.md).
export const TOURNAMENTS_API = '**/rest/v1/rpc/tournaments_sorted*';
export const HOST_COUNTRIES_API = '**/rest/v1/tournament_host_countries*';
