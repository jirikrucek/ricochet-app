import type { TFunction } from 'i18next';

import type { CountryCode } from '@/shared/domain/types/countryCode';
import { all, type OrAll } from '@/shared/domain/types/listSearch';
import { Flag } from './Flag';
import type { FilterOption } from './list-filters/ListFilters';

// The first option of every filter: no narrowing.
export function allFilterOption(t: TFunction): FilterOption {
  const text = t('listFilters.all');
  return { value: all, label: text, text };
}

// The options of a filter by country: "All", then each country with its flag, in
// the order of the UI language.
export function countryFilterOptions({
  offered,
  applied,
  locale,
  t,
}: {
  // The countries some row of the list has.
  offered: CountryCode[];
  applied: OrAll<CountryCode>;
  locale: string;
  t: TFunction;
}): FilterOption[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'accent' });

  // The applied country stays offered even when no row has it any more, so the
  // select, the count and the chip never disagree about it.
  const countryCodes =
    applied === all || offered.includes(applied)
      ? offered
      : [...offered, applied];

  const countryOptions = countryCodes
    .map((countryCode) => ({
      countryCode,
      name: t(`countries.${countryCode}`),
    }))
    .sort((a, b) => collator.compare(a.name, b.name))
    .map(({ countryCode, name }) => {
      const label = (
        <>
          <Flag
            countryCode={countryCode}
            aria-hidden="true"
            className="size-base shrink-0"
          />
          {name}
        </>
      );
      return { value: countryCode, label, text: name };
    });

  return [allFilterOption(t), ...countryOptions];
}
