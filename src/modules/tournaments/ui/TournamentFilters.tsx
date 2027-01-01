import { useMemo, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';

import {
  tournamentFiltersSchema,
  type TournamentFilters as TournamentFilterValues,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import type { CountryCode } from '@/shared/domain/types/countryCode';
import { all } from '@/shared/domain/types/listSearch';
import { countryFilterOptions } from '@/shared/ui/filterOptions';
import {
  ListFilters,
  type FilterDefinition,
  type FilterLinkProps,
} from '@/shared/ui/list-filters/ListFilters';

type TournamentFiltersProps = {
  hostCountries: CountryCode[];
  locale: string;
  // The applied filters.
  values: TournamentFilterValues;
  onApply: (values: TournamentFilterValues) => void;
  FilterLink: ComponentType<FilterLinkProps<TournamentFilterValues>>;
  onUseFilterLink: (href: string) => void;
  announcement: string;
};

// The tournament overview's filters, declared for the generic filters panel.
export function TournamentFilters({
  hostCountries,
  locale,
  values,
  ...listFiltersProps
}: TournamentFiltersProps) {
  const { t } = useTranslation();

  const filters = useMemo<FilterDefinition[]>(
    () => [
      {
        name: 'country',
        label: t('tournaments.filters.country'),
        allValue: all,
        options: countryFilterOptions({
          offered: hostCountries,
          applied: values.country,
          locale,
          t,
        }),
      },
    ],
    [hostCountries, values.country, locale, t],
  );

  return (
    <ListFilters
      filters={filters}
      values={values}
      schema={tournamentFiltersSchema}
      action="/tournaments"
      {...listFiltersProps}
    />
  );
}
