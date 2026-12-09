import path from 'node:path';

import { ensurePlaywrightBrowserInstalled } from './playwrightBrowser.ts';

// Entry point for `npm run test:e2e`, which runs it before it starts Supabase;
// see ensurePlaywrightBrowserInstalled. It looks in the folder the test:e2e
// script gives Playwright, whatever the environment already sets.
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve(
  import.meta.dirname,
  '../../.playwright-browsers',
);

try {
  // Imported after the variable is set: Playwright reads it on load.
  const { chromium } = await import('@playwright/test');
  ensurePlaywrightBrowserInstalled(chromium.executablePath());
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
