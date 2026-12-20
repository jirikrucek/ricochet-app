// Fails when an open Dependabot alert is older than --days, naming each one in
// an error annotation. The update-dependencies workflow runs it weekly, so a
// security update Dependabot couldn't make, which opens no PR and notifies no
// one, fails a run instead. An alert whose PR is open but unmerged counts too.
//
// Input: a file of open alerts, one JSON object per line, as
// `gh api --paginate '.../dependabot/alerts?state=open' --jq '.[]'` writes it.
//
// Usage: node check-stale-alerts.mjs --days <n> <alerts.jsonl>

import { readFileSync } from 'node:fs';

const DAY_MS = 24 * 60 * 60 * 1000;

const args = process.argv.slice(2);
const daysIndex = args.indexOf('--days');
const days = Number(args[daysIndex + 1]);
if (daysIndex === -1 || !Number.isInteger(days) || days < 1) {
  throw new Error('--days must be a positive whole number');
}
const rest = args.filter((_, i) => i !== daysIndex && i !== daysIndex + 1);
const unknown = rest.find((arg) => arg.startsWith('--'));
if (unknown) throw new Error(`Unknown option ${unknown}`);
if (rest.length !== 1) throw new Error('Pass exactly one alerts file');

const alerts = readFileSync(rest[0], 'utf8')
  .split('\n')
  .filter((line) => line.trim() !== '')
  .map((line) => JSON.parse(line));

const now = Date.now();
const stale = alerts.filter(
  (alert) => now - Date.parse(alert.created_at) > days * DAY_MS,
);

// Alert text comes from GitHub and npm, so escape what would end or split a
// workflow command.
function escape(text) {
  return String(text)
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
}

for (const alert of stale) {
  const name = alert.dependency?.package?.name ?? 'unknown package';
  const severity = alert.security_advisory?.severity ?? 'unknown severity';
  const opened = alert.created_at.slice(0, 10);
  console.log(
    `::error title=Dependabot alert open over ${days} days::${escape(
      `#${alert.number} ${name} (${severity}), open since ${opened}, no fix merged: ${alert.html_url}`,
    )}`,
  );
}

if (stale.length > 0) {
  console.log(
    `${stale.length} open Dependabot alert(s) older than ${days} days. Open each one in the Security tab: a failed security update shows its error there.`,
  );
  process.exit(1);
}
console.log(
  `No open Dependabot alert is older than ${days} days (${alerts.length} open).`,
);
