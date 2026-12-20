// Fails when an open Dependabot alert is older than --days, naming each one in
// an error annotation by its number and link only: the repository's Actions
// logs are public, and the link opens only for maintainers. An alert whose
// date can't be read counts as stale. Why the update-dependencies workflow
// runs it: docs/guides/github-automation-guide.md, Stale Dependabot alerts.
//
// Input: a file of open alerts, one JSON object per line, as
// `gh api --paginate '.../dependabot/alerts?state=open' --jq '.[]'` writes it.
//
// Usage: node check-stale-alerts.mjs --days <n> <alerts.jsonl>

import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const DAY_MS = 24 * 60 * 60 * 1000;

const { values, positionals } = parseArgs({
  options: { days: { type: 'string' } },
  allowPositionals: true,
});
const days = Number(values.days);
if (!Number.isInteger(days) || days < 1) {
  throw new Error('--days must be a positive whole number');
}
if (positionals.length !== 1) throw new Error('Pass exactly one alerts file');

const alerts = readFileSync(positionals[0], 'utf8')
  .split('\n')
  .filter((line) => line.trim() !== '')
  .map((line) => JSON.parse(line));

const now = Date.now();
const stale = alerts.filter(
  (alert) => !(now - Date.parse(alert.created_at) <= days * DAY_MS),
);

// The link comes from the API, so escape what would end or split a workflow
// command.
function escapeCommandData(text) {
  return String(text)
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
}

for (const alert of stale) {
  console.log(
    `::error title=Dependabot alert open over ${days} days::${escapeCommandData(
      `#${alert.number}: ${alert.html_url}`,
    )}`,
  );
}

if (stale.length > 0) {
  console.log(
    `${stale.length} open Dependabot alert(s) older than ${days} days, all listed in this step's log. Open each one in the Security tab: it shows why no fix was merged.`,
  );
  process.exit(1);
}
console.log(
  `No open Dependabot alert is older than ${days} days (${alerts.length} open).`,
);
