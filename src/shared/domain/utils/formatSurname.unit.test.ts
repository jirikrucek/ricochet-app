import { describe, expect, it } from 'vitest';

import { formatSurname } from './formatSurname';

describe('formatSurname', () => {
  it('shows the surname alone when there is no prefix or suffix', () => {
    expect(formatSurname({ surname: 'Nováková' })).toBe('Nováková');
  });

  it('puts the prefix before the surname', () => {
    expect(formatSurname({ surnamePrefix: 'de', surname: 'Vries' })).toBe(
      'de Vries',
    );
  });

  it('puts the suffix after the surname', () => {
    expect(formatSurname({ surname: 'Kovář', surnameSuffix: 'jr.' })).toBe(
      'Kovář jr.',
    );
  });

  it('shows prefix, surname, and suffix together', () => {
    expect(
      formatSurname({
        surnamePrefix: 'van den',
        surname: 'Berg',
        surnameSuffix: 'sr.',
      }),
    ).toBe('van den Berg sr.');
  });
});
