import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ensurePlaywrightBrowserInstalled } from './playwrightBrowser';

describe('ensurePlaywrightBrowserInstalled', () => {
  let browsersPath: string;
  let chromiumExecutable: string;

  function install(folder: string, marker = 'INSTALLATION_COMPLETE') {
    mkdirSync(path.join(browsersPath, folder), { recursive: true });
    writeFileSync(path.join(browsersPath, folder, marker), '');
  }

  beforeEach(() => {
    browsersPath = mkdtempSync(path.join(tmpdir(), 'playwright-browsers-'));
    chromiumExecutable = path.join(
      browsersPath,
      'chromium-1255',
      'chrome-linux64',
      'chrome',
    );
  });

  afterEach(() => {
    rmSync(browsersPath, { recursive: true, force: true });
  });

  it('passes when the headless shell of the expected revision is installed', () => {
    install('chromium_headless_shell-1255');

    expect(() =>
      ensurePlaywrightBrowserInstalled(chromiumExecutable),
    ).not.toThrow();
  });

  it('names npm run test:e2e:setup when nothing is installed', () => {
    expect(() => ensurePlaywrightBrowserInstalled(chromiumExecutable)).toThrow(
      'npm run test:e2e:setup',
    );
  });

  it('fails when only a headless shell of another revision is installed', () => {
    install('chromium_headless_shell-1200');

    expect(() => ensurePlaywrightBrowserInstalled(chromiumExecutable)).toThrow(
      'npm run test:e2e:setup',
    );
  });

  it('fails when the headless shell install did not finish', () => {
    install('chromium_headless_shell-1255', 'DEPENDENCIES_VALIDATED');

    expect(() => ensurePlaywrightBrowserInstalled(chromiumExecutable)).toThrow(
      'npm run test:e2e:setup',
    );
  });

  it('leaves it to Playwright when the executable path has no revision folder', () => {
    expect(() =>
      ensurePlaywrightBrowserInstalled(path.join(browsersPath, 'chrome')),
    ).not.toThrow();
  });
});
