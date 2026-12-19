import { describe, expect, it } from 'vitest';

import { isCompatible, licenseProblems } from './licenses';

describe('isCompatible', () => {
  it.each([
    'MIT',
    'MPL-2.0',
    'GPL-3.0-or-later',
    'MIT OR GPL-2.0-only',
    'GPL-2.0-only OR MIT',
    'MIT AND CC0-1.0',
    '(MIT OR SSPL-1.0) AND ISC',
    'MIT OR SSPL-1.0 AND BUSL-1.1',
  ])('accepts %s', (expression) => {
    expect(isCompatible(expression)).toBe(true);
  });

  it.each([
    'GPL-2.0-only',
    'SSPL-1.0',
    'BUSL-1.1',
    'CC-BY-NC-4.0',
    'UNLICENSED',
    'SEE LICENSE IN LICENSE.md',
    'MIT AND SSPL-1.0',
    'SSPL-1.0 AND MIT',
    '(MIT OR ISC) AND SSPL-1.0',
    '(MIT',
    '(MIT ISC',
    'MIT)',
    'MIT OR',
    '',
  ])('rejects %j', (expression) => {
    expect(isCompatible(expression)).toBe(false);
  });
});

describe('licenseProblems', () => {
  const lockfile = {
    packages: {
      '': { name: 'app', version: '1.0.0' },
      'node_modules/good': { version: '1.0.0', license: 'MIT' },
      'node_modules/good/node_modules/@scope/bad': {
        version: '2.0.0',
        license: 'SSPL-1.0',
      },
      'node_modules/alias': { name: 'silent', version: '3.0.0' },
      'node_modules/legacy': { version: '4.0.0', license: ['MIT'] },
    },
  };

  it('names each package without a compatible license', () => {
    expect(licenseProblems({ 'package-lock.json': lockfile }, {})).toEqual([
      'package-lock.json: @scope/bad@2.0.0 declares SSPL-1.0',
      'package-lock.json: silent@3.0.0 declares no license',
      'package-lock.json: legacy@4.0.0 declares no license',
    ]);
  });

  it('accepts a reviewed version, and no other', () => {
    expect(
      licenseProblems(
        { 'package-lock.json': lockfile },
        { '@scope/bad@2.0.0': 'why', 'silent@2.0.0': 'why' },
      ),
    ).toEqual([
      'package-lock.json: silent@3.0.0 declares no license',
      'package-lock.json: legacy@4.0.0 declares no license',
      'silent@2.0.0 is reviewed but no lockfile needs it: remove it',
    ]);
  });

  it('refuses a lockfile that lists no package', () => {
    expect(() =>
      licenseProblems({ 'package-lock.json': { packages: {} } }, {}),
    ).toThrow('lists no package');
  });
});
