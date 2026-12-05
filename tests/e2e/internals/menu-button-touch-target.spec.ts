// An internals test (docs/standards/testing-standard.md): it checks that the
// menu button's touch target is at least 48×48px. No spec scenario states it:
// a px value fails test 2 of the Triage Guide's Scenario tests, "A user
// perceives it", which excludes px values.

import { expect, test } from '../fixtures';
import { PHONE, boxOf, menuButton, openAt } from '../app/shell';

test.describe('Menu button touch target', () => {
  test('Menu button is at least 48×48px', async ({ page }) => {
    await openAt(page, PHONE);

    const box = await boxOf(menuButton(page));
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  });
});
