import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

import playwrightConfig from '../../playwright.config.ts';

// Each ban in the Testing Standard's "Test quality" section fires on a sample
// of the form it bans. A selector that is well-formed but never matches fails
// silently, so a guard counts only once a test has watched it go red.

const eslint = new ESLint();
// Real files: type-aware parsing rejects a path that no tsconfig covers.
const unitTest = 'src/modules/players/ui/pageRange.unit.test.ts';
const toolTest = 'tools/eslint/designTokens.unit.test.ts';
const e2eSpec = 'tests/e2e/players/listing.spec.ts';

async function lint(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath });
  // A sample that doesn't parse would pass every "allows" case.
  expect(result!.fatalErrorCount).toBe(0);
  return result!.messages.map(({ ruleId }) => ruleId);
}

// The first, type-aware lint can outlast a test's time limit in CI.
beforeAll(() => lint('', unitTest), 30_000);

const objects = ['it', 'describe', 'test'];
const properties = ['skip', 'only', 'fixme', 'todo', 'skipIf', 'runIf'];
const calls = objects.flatMap((object) =>
  properties.map((property) => `${object}.${property}('x', () => {})`),
);

describe('the disabled test rules', () => {
  describe.each([
    ['a unit test in src/', unitTest],
    ['a unit test outside src/', toolTest],
    ['an E2E spec', e2eSpec],
  ])('in %s', (_where, file) => {
    it.each(calls)('rejects %s', async (code) => {
      expect(await lint(code, file)).toContain('no-restricted-properties');
    });

    it.each(["xit('x', () => {})", "xdescribe('x', () => {})"])(
      'rejects %s',
      async (code) => {
        expect(await lint(code, file)).toContain('no-restricted-syntax');
      },
    );

    it('allows a test that runs', async () => {
      const ruleIds = await lint("it('x', () => {})", file);
      expect(ruleIds).not.toContain('no-restricted-properties');
      expect(ruleIds).not.toContain('no-restricted-syntax');
    });
  });

  it.each([
    "test.describe.skip('x', () => {})",
    "test.describe.only('x', () => {})",
    "test.describe.fixme('x', () => {})",
    "test.describe['only']('x', () => {})",
  ])('rejects %s in an E2E spec', async (code) => {
    expect(await lint(code, e2eSpec)).toContain('no-restricted-syntax');
  });

  it("allows Playwright's test.describe in an E2E spec", async () => {
    const ruleIds = await lint("test.describe('x', () => {})", e2eSpec);
    expect(ruleIds).not.toContain('no-restricted-properties');
    expect(ruleIds).not.toContain('no-restricted-syntax');
  });
});

describe("Playwright's config", () => {
  it('fails a run with a committed .only, never retries, and keeps a trace of a failure', () => {
    expect(playwrightConfig.forbidOnly).toBe(true);
    expect(playwrightConfig.retries).toBe(0);
    expect(playwrightConfig.use?.trace).toBe('retain-on-failure');
  });
});
