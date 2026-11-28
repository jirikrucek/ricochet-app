// An internals test (docs/standards/testing-standard.md): it checks the
// accessibility fixture in tests/e2e/fixtures.ts, which every E2E test relies
// on, not behaviour a visitor sees. No spec scenario covers it.

import { accessibilityViolations, expect, test, type Page } from '../fixtures';

// A button with no accessible name breaks the WCAG A rule button-name,
// without logging an error that would fail the test on its own.
async function addUnnamedButton(page: Page) {
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.id = 'unnamed';
    document.body.append(button);
  });
}

test.describe('The accessibility fixture', () => {
  test('reports a violation by rule and element', async ({ page, baseURL }) => {
    await page.goto('/');
    await addUnnamedButton(page);

    const violations = await accessibilityViolations(
      page,
      new URL(baseURL!).origin,
    );
    expect(violations).toEqual([
      expect.stringMatching(/^axe button-name on .*: .*#unnamed: /),
    ]);

    // Leaves the page accessible again, so the fixture passes this test.
    await page.locator('#unnamed').evaluate((button) => button.remove());
  });

  // The expected failure counts as a pass, and the case would fail if the
  // fixture let the violation through.
  test('fails a test on an accessibility violation', async ({ page }) => {
    test.fail();
    await page.goto('/');

    await addUnnamedButton(page);
  });
});
