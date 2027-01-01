import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import type {
  TournamentOverviewView,
  TournamentSort,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { useTournamentsPage } from '@/modules/tournaments/data-access/useTournamentsPage';
import { TournamentTable } from '@/modules/tournaments/ui/TournamentTable';
import { ListLoadError } from '@/shared/ui/ListLoadError';
import { ListTableSkeleton } from '@/shared/ui/ListTableSkeleton';

const routeApi = getRouteApi('/tournaments/');

// What activating a column's header changes: the sorted column reverses, and the
// other one starts in its own first direction.
function sortChange(
  view: TournamentOverviewView,
  column: TournamentSort,
): Pick<TournamentOverviewView, 'sort' | 'direction'> {
  if (column === view.sort) {
    return {
      sort: column,
      direction: view.direction === 'asc' ? 'desc' : 'asc',
    };
  }
  return { sort: column, direction: column === 'name' ? 'asc' : 'desc' };
}

export function TournamentOverview() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-lg">
      <h1 className="type-display-xl m-0 text-ink">
        {t('tournaments.heading')}
      </h1>
      <TournamentOverviewContent />
    </div>
  );
}

// The URL is the only view state (ADR 0032): this reads the validated search and
// turns every view change into one navigation. The rows come from the backend,
// and until those of a new view arrive, the previous ones stay on screen.
function TournamentOverviewContent() {
  const { t, i18n } = useTranslation();
  const search = routeApi.useSearch();
  const navigate = useNavigate({ from: '/tournaments/' });
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const tournamentsPage = useTournamentsPage(search, locale);

  if (tournamentsPage.isPending) {
    return <ListTableSkeleton label={t('tournaments.loading')} />;
  }

  if (tournamentsPage.isError) {
    return (
      <ListLoadError
        message={t('tournaments.error.message')}
        isRetrying={tournamentsPage.isFetching}
        onRetry={() => void tournamentsPage.refetch()}
      />
    );
  }

  if (tournamentsPage.data.total === 0) {
    return (
      <p className="type-body-md m-0 text-muted">{t('tournaments.empty')}</p>
    );
  }

  return (
    <div aria-busy={tournamentsPage.isPlaceholderData}>
      <TournamentTable
        rows={tournamentsPage.data.rows}
        locale={locale}
        sort={search.sort}
        direction={search.direction}
        onSort={(column) =>
          void navigate({
            search: (previous) => ({
              ...previous,
              ...sortChange(previous, column),
            }),
          })
        }
      />
    </div>
  );
}
