import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

import { e2ePort } from './tools/git/worktreeEnv';

const configDir = path.dirname(fileURLToPath(import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve(
  configDir,
  '.playwright-browsers',
);

// 4173, or a port of the worktree's own, so E2E runs in several worktrees
// don't collide (tools/git/worktreeEnv.ts).
const port = e2ePort(configDir);
const baseURL = `http://127.0.0.1:${port}`;

// E2E tests reach only the local Supabase (docs/standards/testing-standard.md). The
// global setup and the web server wrapper find it, so loading this config
// never needs it.
export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/support/playwrightLocalSupabase.ts',
  fullyParallel: true,
  // A committed test.only fails the run instead of silently skipping the rest.
  forbidOnly: true,
  // A flaky test is a bug, never retried (docs/standards/testing-standard.md).
  retries: 0,
  // Memory sets the limit, not CPU: when the dev container runs short of it,
  // the kernel evicts files in use and reads them again, and page loads stall
  // past their timeouts (#694). 7 workers stalled with 3.2 GB for the suite,
  // while 4 passed with 2.8 GB. 4 is also one per vCPU of the GitHub runner,
  // which hosts Supabase and the web server too.
  workers: 4,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    channel: undefined,
    baseURL,
    // Retries are 0, so only a trace kept on failure can show why a test
    // failed. The HTML report holds it.
    trace: 'retain-on-failure',
  },
  webServer: {
    // A production build served by `vite preview`, not the dev server: every
    // test opens a fresh browser context, and the dev server transforms and
    // serves hundreds of unbundled modules per page load. Under parallel
    // workers that timed out page loads; the build loads in a few requests.
    command: `node tests/support/runWithLocalSupabaseEnv.ts npm run test:e2e:serve -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    // Always start our own server: attaching to whatever already listens on
    // the port makes runs depend on the machine's state.
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      // Points Sentry at the web server itself, so tests can intercept the
      // envelopes it sends and assert that a failure was reported. Nothing
      // leaves the machine.
      VITE_SENTRY_DSN: `http://e2e@127.0.0.1:${port}/1`,
      // The release, as on Vercel: without one Sentry sends no session records.
      VERCEL_GIT_COMMIT_SHA: 'e2e',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
