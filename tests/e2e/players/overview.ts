import {
  expect,
  type APIRequestContext,
  type Page,
  type Route,
} from '@playwright/test';

import { waitForFonts } from '../app/shell';
import { bodyRows, fulfillRows, listTable } from '../listOverview';

export * from '../listOverview';

type Viewport = { width: number; height: number };

// The day the ranking is for, unless a test names another. The app asks for today's
// ranking, which changes as the seeded results grow older.
const RANKING_DATE = '2027-01-02';

export async function openOverview(
  page: Page,
  search = '',
  viewport?: Viewport,
  rankingDate = RANKING_DATE,
) {
  if (viewport) await page.setViewportSize(viewport);
  // Adds the day to the app's own request, then leaves it to the backend or to the
  // handler a test added before. A second call's handler runs first, so it wins.
  await page.route(PLAYERS_API, (route) => {
    const url = new URL(route.request().url());
    if (!url.searchParams.has('ranking_date')) {
      url.searchParams.set('ranking_date', rankingDate);
    }
    return route.fallback({ url: url.href });
  });
  await page.goto(`/players${search ? `?${search}` : ''}`);
  await waitForFonts(page);
}

export {
  listTable as playersTable,
  shownCountries as shownNationalities,
} from '../listOverview';

export async function expectPlayersListed(page: Page) {
  await expect(bodyRows(page).first()).toBeVisible();
}

export function rowFor(page: Page, surname: string, firstName: string) {
  return bodyRows(page)
    .filter({ has: page.getByRole('cell', { name: surname, exact: true }) })
    .filter({ has: page.getByRole('cell', { name: firstName, exact: true }) });
}

// Connection to the local Supabase, set by playwright.config.ts from
// tests/support/localSupabaseEnv.ts (docs/standards/testing-standard.md).
export function localSupabase() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error('playwright.config.ts did not set the local Supabase env');
  }
  return {
    playersUrl: `${url}/rest/v1/players`,
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  };
}

export type ShownPlayer = { surname: string; firstName: string };

async function shownPlayers(page: Page): Promise<ShownPlayer[]> {
  await expectPlayersListed(page);
  // One round trip for all rows; per-row role queries are slow at 50 rows.
  return bodyRows(page).evaluateAll((rows) =>
    rows.map((row) => {
      const [, surname, firstName] = Array.from(
        row.querySelectorAll('td'),
        // innerText leaves out the first name hidden in the surname's cell.
        (cell) => cell.innerText.trim(),
      );
      return { surname, firstName };
    }),
  );
}

// Every player of a view in display order, read page by page until the
// summary's last row is the total.
export async function playersAcrossPages(page: Page, search = '') {
  const all: ShownPlayer[] = [];
  for (let pageNumber = 1; pageNumber <= 10; pageNumber++) {
    const params = new URLSearchParams(search);
    if (pageNumber > 1) params.set('page', String(pageNumber));
    await openOverview(page, params.toString());
    all.push(...(await shownPlayers(page)));
    // Any UI language: the summary is the one text with "from–to … total".
    const text = await page
      .getByRole('paragraph')
      .filter({ hasText: /^\D*\d+–\d+\D+\d+\D*$/ })
      .innerText();
    const [, , to, total] = /(\d+)–(\d+)\D+(\d+)/.exec(text)!.map(Number);
    if (to >= total) break;
  }
  return all;
}

export function indexOfPlayer(
  players: ShownPlayer[],
  surname: string,
  firstName?: string,
) {
  const index = players.findIndex(
    (p) =>
      p.surname === surname &&
      (firstName === undefined || p.firstName === firstName),
  );
  expect(
    index,
    `${firstName ?? ''} ${surname} should be listed`,
  ).toBeGreaterThanOrEqual(0);
  return index;
}

export function surnameHeader(page: Page) {
  return listTable(page).getByRole('columnheader', { name: 'Surname' });
}

export function surnameSortButton(page: Page) {
  return surnameHeader(page).getByRole('button', { name: 'Surname' });
}

// The players a PostgREST filter returns from the local seed, as the overview
// shows them, for comparing a filtered view with the data behind it.
export async function seededPlayers(
  request: APIRequestContext,
  filter: Record<string, string> = {},
): Promise<ShownPlayer[]> {
  const { playersUrl, headers } = localSupabase();
  const params = new URLSearchParams({
    select: 'first_name,surname_prefix,surname,surname_suffix',
  });
  for (const [column, value] of Object.entries(filter)) {
    params.set(column, `eq.${value}`);
  }
  const response = await request.get(`${playersUrl}?${params}`, { headers });
  expect(response.ok()).toBe(true);
  const rows = (await response.json()) as {
    first_name: string;
    surname_prefix: string | null;
    surname: string;
    surname_suffix: string | null;
  }[];
  return rows.map((row) => ({
    surname: [row.surname_prefix, row.surname, row.surname_suffix]
      .filter(Boolean)
      .join(' '),
    firstName: row.first_name,
  }));
}

export function asNameSet(players: ShownPlayer[]) {
  return new Set(players.map((p) => `${p.firstName} ${p.surname}`));
}

// The visible no-match message (the live region repeats it after a filter
// change, so `getByText` can match two elements). `text` is the message in
// another UI language.
export function noMatchMessage(
  page: Page,
  text = 'No players match the selected filters',
) {
  return page.getByRole('paragraph').filter({ hasText: text });
}

// The two backend calls behind the overview, for the states the seed can't
// produce (docs/standards/testing-standard.md).
export const PLAYERS_API = '**/rest/v1/rpc/players_sorted*';
export const NATIONALITIES_API = '**/rest/v1/player_nationalities*';

export type PlayerRowInApi = {
  id: number;
  first_name: string;
  surname_prefix: string | null;
  surname: string;
  surname_suffix: string | null;
  nationality: string;
  sex: 'male' | 'female';
  rank: number | null;
  points: number;
};

// Answers a players request with these rows.
export function fulfillPlayers(
  route: Route,
  rows: PlayerRowInApi[],
  total?: number,
) {
  return fulfillRows(route, rows, total);
}

// Pretends the backend holds `total` players, more than the seed has, answering
// each page request with the rows of that page.
export function pretendPlayerCount(page: Page, total: number) {
  return page.route(PLAYERS_API, (route) => {
    const params = new URL(route.request().url()).searchParams;
    const offset = Number(params.get('offset') ?? 0);
    const limit = Number(params.get('limit'));
    const count = Math.max(0, Math.min(limit, total - offset));
    const rows = Array.from({ length: count }, (_, index) => ({
      id: offset + index + 1,
      first_name: 'Alex',
      surname_prefix: null,
      surname: `Example${offset + index + 1}`,
      surname_suffix: null,
      nationality: 'CZ',
      sex: 'male' as const,
      rank: null,
      points: 0,
    }));
    return fulfillPlayers(route, rows, total);
  });
}
