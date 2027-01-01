import { useMemo, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';

import { sexes, type Nationality } from '@/modules/players/domain/types/player';
import {
  playerFiltersSchema,
  type PlayerFilters as PlayerFilterValues,
} from '@/modules/players/domain/types/playerOverviewSearch';
import { all } from '@/shared/domain/types/listSearch';
import {
  allFilterOption,
  countryFilterOptions,
} from '@/shared/ui/filterOptions';
import {
  ListFilters,
  type FilterDefinition,
  type FilterLinkProps,
} from '@/shared/ui/list-filters/ListFilters';

type PlayerFiltersProps = {
  nationalities: Nationality[];
  locale: string;
  // The applied filters.
  values: PlayerFilterValues;
  onApply: (values: PlayerFilterValues) => void;
  FilterLink: ComponentType<FilterLinkProps<PlayerFilterValues>>;
  onUseFilterLink: (href: string) => void;
  announcement: string;
};

// The player overview's filters, declared for the generic filters panel.
export function PlayerFilters({
  nationalities,
  locale,
  values,
  onApply,
  FilterLink,
  onUseFilterLink,
  announcement,
}: PlayerFiltersProps) {
  const { t } = useTranslation();

  const filters = useMemo<FilterDefinition[]>(() => {
    return [
      {
        name: 'nationality',
        label: t('players.filters.nationality'),
        allValue: all,
        options: countryFilterOptions({
          offered: nationalities,
          applied: values.nationality,
          locale,
          t,
        }),
      },
      {
        name: 'sex',
        label: t('players.filters.sex'),
        allValue: all,
        options: [
          allFilterOption(t),
          ...sexes.map((sex) => ({
            value: sex,
            label: t(`players.sex.${sex}`),
            text: t(`players.sex.${sex}`),
          })),
        ],
      },
    ];
  }, [nationalities, values.nationality, locale, t]);

  return (
    <ListFilters
      filters={filters}
      values={values}
      schema={playerFiltersSchema}
      action="/players"
      onApply={onApply}
      FilterLink={FilterLink}
      onUseFilterLink={onUseFilterLink}
      announcement={announcement}
    />
  );
}
