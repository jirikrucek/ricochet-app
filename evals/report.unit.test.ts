import { describe, expect, it } from 'vitest';

import { type GradedRun, resultLines } from './report';

const run = (
  caseId: string,
  config: string,
  pass: boolean,
  tokens = { input: 10_000, cachedInput: 4_000, output: 500 },
): GradedRun => ({ caseId, config, pass, tokens });

describe('resultLines', () => {
  const runs = [
    run('last-page', 'claude:sonnet:medium', true),
    run('last-page', 'claude:sonnet:medium', true),
    run('last-page', 'claude:sonnet:medium', false),
    run('last-page', 'codex:gpt-6.2-sol:medium', false),
    run('clean-page', 'claude:sonnet:medium', true),
  ];
  const lines = resultLines(
    ['last-page', 'clean-page'],
    ['claude:sonnet:medium', 'codex:gpt-6.2-sol:medium'],
    runs,
  );

  it('gives the pass rate per case and config, and over all cases', () => {
    expect(lines.slice(0, 4)).toEqual([
      'case            claude:sonnet:medium  codex:gpt-6.2-sol:medium',
      'last-page       2/3 (67%)             0/1 (0%)',
      'clean-page      1/1 (100%)            -',
      'all cases       3/4 (75%)             0/1 (0%)',
    ]);
  });

  it('gives the tokens each config used', () => {
    expect(lines.slice(4)).toEqual([
      'input tokens    40,000                10,000',
      'of them cached  16,000                4,000',
      'output tokens   2,000                 500',
    ]);
  });

  it('shows a config without runs as empty', () => {
    expect(resultLines(['last-page'], ['claude:opus:high'], [])).toEqual([
      'case            claude:opus:high',
      'last-page       -',
      'all cases       -',
      'input tokens    0',
      'of them cached  0',
      'output tokens   0',
    ]);
  });
});
