// An internals test (docs/standards/testing-standard.md): it checks the width
// of the shared Sheet component (src/ui/sheet.tsx), a design-system detail no
// spec scenario states. It guards the bug in
// https://github.com/jirikrucek/ricochet-app/issues/92, where a sheet without
// a width override collapsed to 8px at the sm breakpoint and wider. The sheet's
// width cap now starts at the tablet breakpoint (744px) and wider.
// The tests open the mobile menu, a side sheet, to get one on screen.

import { expect, test } from '../fixtures';
import { boxOf, menu, openAt, openMenu } from '../app/shell';

test.describe('Sheet width at the tablet breakpoint and wider', () => {
  // Narrow enough that the menu button is shown (the tablet breakpoint is
  // 744px). The sheet's width cap starts at the tablet breakpoint, where the
  // menu closes itself, so the menu never shows that cap.
  const MENU_VIEWPORT = { width: 700, height: 800 };
  const TABLET_VIEWPORT = { width: 800, height: 800 };

  test('Menu keeps its own width', async ({ page }) => {
    await openAt(page, MENU_VIEWPORT);

    await openMenu(page);

    await expect.poll(async () => (await boxOf(menu(page))).width).toBe(320);
  });

  // The probe below stands in for a menu at the tablet breakpoint, and relies
  // on the menu closing there: a menu left open would be capped by its
  // `data-[side=right]:tablet:max-w-80` override, which no other test covers.
  test('Menu closes at the tablet breakpoint', async ({ page }) => {
    await openAt(page, MENU_VIEWPORT);
    await openMenu(page);

    await page.setViewportSize(TABLET_VIEWPORT);

    await expect(menu(page)).toBeHidden();
  });

  // The menu overrides the sheet's max-width, which hides a broken default.
  // Copy the menu's classes onto a probe element at the tablet breakpoint, with
  // its override classes dropped, so the width comes from the base
  // SheetContent rules in the built stylesheet, on each side it supports. For
  // the right side the base class is added back: tailwind-merge dropped it
  // from the DOM in favour of the override, but its rule is still in the
  // stylesheet.
  for (const side of ['right', 'left'] as const) {
    test(`Sheet without a width override is 384px wide on the ${side}`, async ({
      page,
    }) => {
      await openAt(page, MENU_VIEWPORT);
      await openMenu(page);
      const classes = await menu(page).evaluate((element) =>
        element.className.split(' '),
      );
      await page.setViewportSize(TABLET_VIEWPORT);
      await page.evaluate(
        ({
          sheetClasses,
          sheetSide,
        }: {
          sheetClasses: string[];
          sheetSide: string;
        }) => {
          const probe = document.createElement('div');
          probe.id = 'sheet-probe';
          probe.className = sheetClasses
            .filter(
              (name) =>
                name !== 'max-w-80' &&
                name !== 'data-[side=right]:tablet:max-w-80',
            )
            .concat(`data-[side=${sheetSide}]:tablet:max-w-sm`)
            .join(' ');
          probe.setAttribute('data-side', sheetSide);
          document.body.append(probe);
        },
        { sheetClasses: classes, sheetSide: side },
      );

      // The sheet is 75% of the viewport (600px) capped at 24rem. A cap
      // resolved against the 8px spacing token would leave it 8px wide.
      await expect
        .poll(async () => (await boxOf(page.locator('#sheet-probe'))).width)
        .toBe(384);
    });
  }
});
