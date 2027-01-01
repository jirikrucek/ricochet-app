import { expect, type Page } from '@playwright/test';

import { rowFor } from './overview';

export * from './overview';

// The backend call behind the detail page, for the states the seed can't produce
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
