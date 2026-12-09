import { existsSync } from 'node:fs';
import path from 'node:path';

// The E2E tests run Chromium headless, which Playwright serves from the
// headless shell that `npm run test:e2e:setup` installs next to the full
// Chromium, under the same revision number.
const SETUP_MESSAGE =
  "Playwright's Chromium is not installed in .playwright-browsers. Run `npm run test:e2e:setup`, then rerun the tests (see docs/guides/testing-guide.md).";

/**
 * Throws when the headless shell for the installed Playwright is missing,
 * so `npm run test:e2e` fails before it starts Supabase. `chromiumExecutable`
 * is `chromium.executablePath()`, which names the expected path whether or not
 * the browser exists. When it doesn't follow the `chromium-<revision>` layout
 * this does nothing and Playwright reports the missing browser itself.
 */
export function ensurePlaywrightBrowserInstalled(chromiumExecutable: string) {
  const segments = chromiumExecutable.split(path.sep);
  const index = segments.findIndex((segment) => /^chromium-\d+$/.test(segment));
  if (index === -1) return;

  const revision = segments[index].slice('chromium-'.length);
  const browsersPath = segments.slice(0, index).join(path.sep);
  const installed = path.join(
    browsersPath,
    `chromium_headless_shell-${revision}`,
    'INSTALLATION_COMPLETE',
  );
  if (!existsSync(installed)) throw new Error(SETUP_MESSAGE);
}
