import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const eslint = new ESLint();
const component = 'src/modules/players/ui/PlayerTable.tsx';
const testFile = 'src/modules/players/ui/pageRange.unit.test.ts';

async function lint(code: string, filePath = component) {
  const [result] = await eslint.lintText(code, { filePath });
  // A sample that doesn't parse would pass every "accepts" case.
  expect(result!.fatalErrorCount).toBe(0);
  return result!.messages
    .filter(({ ruleId }) => ruleId === 'project/design-tokens')
    .map(({ message }) => message);
}

// The first, type-aware lint can outlast a test's time limit in CI. The app and
// the test files belong to two TypeScript projects, so warm up both.
beforeAll(async () => {
  await lint('');
  await lint('', testFile);
}, 30_000);

const classes = (names: string) =>
  `export const names = ${JSON.stringify(names)};`;

describe('the design token rule', () => {
  it.each([
    'sm:flex',
    'md:flex',
    'lg:flex',
    'xl:flex',
    '2xl:flex',
    'max-md:hidden',
    'not-sm:flex',
    'not-max-md:flex',
    'min-[600px]:flex',
    'max-[600px]:hidden',
    'data-[side=right]:sm:flex',
    'font-thin',
    'font-medium',
    'hover:font-black',
    'font-[600]',
    '[font-weight:600]',
    'text-xs',
    'text-sm',
    'text-sm/6',
    'bg-[#fff]',
    'text-[#FF385C]/80',
    'shadow-[0_0_0_1px_#000000]',
    '[color:#fff]',
    'bg-[linear-gradient(90deg,#fff_0%,red)]',
    'p-4',
    '-mt-2',
    'gap-x-1.5',
    'space-y-2',
    'scroll-my-1',
    'm-px',
    'px-[13px]!',
    'pb-[calc(var(--spacing-base)+2px)]',
    'size-4',
    'inline-4',
    'block-4',
    'min-inline-4',
    'max-block-[16px]',
    'h-12',
    'w-20',
    '-left-1',
    'inset-x-2',
    'translate-y-4',
    'max-w-[16px]',
    'min-h-[1rem]',
    'data-[side=bottom]:top-1',
    "[&_svg:not([class*='size-'])]:size-4",
    'bg-muted',
    'hover:bg-muted/50',
  ])('rejects %s', async (name) => {
    expect(await lint(classes(name))).toHaveLength(1);
  });

  it.each([
    'p-base gap-sm size-base top-md -mx-xs scroll-my-xs',
    'tablet:flex data-[side=left]:tablet:max-w-sm max-tablet:hidden not-tablet:flex',
    'inline-block inline-flex inline-grid block hidden',
    'inline-base block-base min-inline-0 inline-1/2 inline-auto inline-full',
    'type-body-sm text-body-sm font-sans',
    'bg-accent bg-muted-soft text-muted-foreground',
    'bg-(--color-ink) w-(--anchor-width) p-(--card-padding)',
    'p-0 m-0 inset-0 gap-[0px] mt-[0]',
    'w-1/2 w-3/4 top-1/2 -translate-y-1/2',
    'w-full h-auto mt-auto max-w-xs min-w-0 h-px translate-y-px',
    'w-24 h-9 size-3.5 min-w-36 max-w-80 -bottom-2.5',
    'translate-x-[-2.5rem] translate-y-[calc(-50%-2px)]',
    'pb-[env(safe-area-inset-bottom)] p-[var(--spacing-2)]',
    'slide-in-from-top-2 ring-3 z-50 inset-ring-2 border-2',
    'a[href="#add"] fill-[url(#add_gradient)]',
  ])('accepts %s', async (names) => {
    expect(await lint(classes(names))).toEqual([]);
  });

  it.each([
    ['size-4', "Use 'size-base' instead of 'size-4'."],
    ['hover:-left-1', "Use '-left-xs' instead of 'hover:-left-1'."],
    ['top-[-8px]', "Use '-top-sm' instead of 'top-[-8px]'."],
    ['p-4', "Use 'p-base' instead of 'p-4'."],
    ['block-4', "Use 'block-base' instead of 'block-4'."],
    [
      'min-inline-2',
      "Use 'min-inline-(--spacing-sm)' instead of 'min-inline-2'.",
    ],
    // w-sm is Tailwind's container width, not the spacing token.
    ['w-2', "Use 'w-(--spacing-sm)' instead of 'w-2'."],
  ])('names the token for %s', async (name, message) => {
    expect(await lint(classes(name))).toEqual([message]);
  });

  it.each([
    ['a JSX attribute', 'export const A = () => <div className="size-4" />;'],
    ['a template literal', 'export const a = (b: string) => `size-4 ${b}`;'],
    ['a prefix before a value', 'export const a = (b: string) => `sm:${b}`;'],
  ])('reads %s', async (_form, code) => {
    expect(await lint(code)).toHaveLength(1);
  });

  it('leaves test files alone', async () => {
    expect(await lint(classes('size-4'), testFile)).toEqual([]);
  });
});
