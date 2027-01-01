import {
  getRouteApi,
  Link,
  useLocation,
  useRouter,
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { itemsPerPage } from '@/config/pagination';
import type { Tournament } from '@/modules/tournaments/domain/types/tournament';
import type { TournamentOverviewPage } from '@/modules/tournaments/domain/types/tournamentOverviewPage';
import type {
  TournamentFilters as TournamentFilterValues,
  TournamentOverviewView,
  TournamentSort,
} from '@/modules/tournaments/domain/types/tournamentOverviewSearch';
import { useTournamentHostCountries } from '@/modules/tournaments/data-access/useTournamentHostCountries';
import { useTournamentsPage } from '@/modules/tournaments/data-access/useTournamentsPage';
import { TournamentFilters } from '@/modules/tournaments/ui/TournamentFilters';
import { overviewReturnState } from '@/modules/tournaments/domain/utils/overviewReturn';
import { inlineLinkClassName } from '@/modules/tournaments/ui/inlineLinkClassName';
import { TournamentTable } from '@/modules/tournaments/ui/TournamentTable';
import type { CountryCode } from '@/shared/domain/types/countryCode';
import type { FilterLinkProps } from '@/shared/ui/list-filters/ListFilters';
import { ListLoadError } from '@/shared/ui/ListLoadError';
import { ListPagination } from '@/shared/ui/ListPagination';
import { ListTableSkeleton } from '@/shared/ui/ListTableSkeleton';
import { pageBounds } from '@/shared/ui/pageRange';
import { useCanonicalPage } from '@/shared/ui/useCanonicalPage';
import { useFilterAnnouncement } from '@/shared/ui/useFilterAnnouncement';
import { usePageChangeOrientation } from '@/shared/ui/usePageChangeOrientation';

const routeApi = getRouteApi('/tournaments/');

// Each view change keeps the other search params and returns to page 1 in the
// same history entry. The route strips default values from the URL.
function viewChange(change: Partial<TournamentOverviewView>) {
  return {
    from: '/tournaments/',
    to: '.',
    search: (previous: TournamentOverviewView) => ({
      ...previous,
      ...change,
      page: undefined,
    }),
  } as const;
}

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

function TournamentFilterLink({
  change,
  ...props
}: FilterLinkProps<TournamentFilterValues>) {
  return <Link {...viewChange(change)} {...props} />;
}

function renderPageLink(page: number) {
  return (
    <Link
      from="/tournaments/"
      to="."
      search={(previous) => ({ ...previous, page })}
    />
  );
}

// The link carries the view on screen, so the tournament's page can lead back to it.
function TournamentLink({
  tournament: { id, name },
  view,
}: {
  tournament: Tournament;
  view: TournamentOverviewView;
}) {
  return (
    <Link
      to="/tournaments/$tournamentId"
      params={{ tournamentId: String(id) }}
      state={overviewReturnState(view)}
      className={inlineLinkClassName}
    >
      {name}
    </Link>
  );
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

function TournamentOverviewContent() {
  const { t, i18n } = useTranslation();
  const search = routeApi.useSearch();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const hostCountries = useTournamentHostCountries();
  const tournamentsPage = useTournamentsPage(search, locale);

  if (hostCountries.isPending || tournamentsPage.isPending) {
    return <ListTableSkeleton label={t('tournaments.loading')} />;
  }

  if (hostCountries.isError || tournamentsPage.isError) {
    return (
      <ListLoadError
        message={t('tournaments.error.message')}
        isRetrying={hostCountries.isFetching || tournamentsPage.isFetching}
        onRetry={() => {
          if (hostCountries.isError) void hostCountries.refetch();
          if (tournamentsPage.isError) void tournamentsPage.refetch();
        }}
      />
    );
  }

  return (
    <TournamentResults
      hostCountries={hostCountries.data}
      tournamentsPage={tournamentsPage.data}
      isShowingPreviousPage={tournamentsPage.isPlaceholderData}
      locale={locale}
    />
  );
}

// The URL is the only view state (ADR 0032): this reads the validated search and
// turns every view change into one navigation. The rows come from the backend,
// and until those of a new view arrive, the previous ones stay on screen.
function TournamentResults({
  hostCountries,
  tournamentsPage,
  isShowingPreviousPage,
  locale,
}: {
  hostCountries: CountryCode[];
  tournamentsPage: TournamentOverviewPage;
  isShowingPreviousPage: boolean;
  locale: string;
}) {
  const { t } = useTranslation();
  const search = routeApi.useSearch();
  const router = useRouter();
  const href = useLocation({ select: (location) => location.href });

  const { rows, total, page, pageCount } = tournamentsPage;
  // Every tournament has a host country, regardless of the applied filter.
  const isEmpty = hostCountries.length === 0;
  const emptyMessage = t(
    isEmpty ? 'tournaments.empty' : 'tournaments.noMatch.message',
  );
  const hasRows = !isEmpty && total > 0;
  // The one place the "Showing X–Y of Z" text is built: the pagination shows
  // it and the page-change orientation announces it.
  const summary = t('listPagination.summary', {
    ...pageBounds(page, itemsPerPage, total),
    total,
  });
  const filterResult = useFilterAnnouncement({
    history: router.history,
    href,
    resultText: hasRows ? summary : emptyMessage,
    isShowingPreviousPage,
  });

  function applyFilters(values: TournamentFilterValues) {
    const navigation = viewChange(values);
    const destination = router.buildLocation(navigation).href;
    filterResult.announceDestination(destination);
    if (destination !== href) void router.navigate(navigation);
  }

  // The page on screen says nothing yet about the page in the URL while it is
  // only the previous view's.
  useCanonicalPage(search.page, isShowingPreviousPage ? search.page : page);

  const { tableRef, captionRef, announcement } = usePageChangeOrientation(
    search,
    page,
    summary,
    isShowingPreviousPage,
    filterResult.isFilterDestination,
  );

  return (
    <div className="flex flex-col gap-lg" aria-busy={isShowingPreviousPage}>
      <TournamentFilters
        hostCountries={hostCountries}
        locale={locale}
        values={{ country: search.country }}
        onApply={applyFilters}
        FilterLink={TournamentFilterLink}
        onUseFilterLink={filterResult.announceDestination}
        announcement={filterResult.announcement}
      />
      {hasRows ? (
        <>
          <TournamentTable
            tableRef={tableRef}
            captionRef={captionRef}
            rows={rows}
            renderName={(tournament) => (
              <TournamentLink tournament={tournament} view={search} />
            )}
            locale={locale}
            sort={search.sort}
            direction={search.direction}
            onSort={(column) =>
              void router.navigate(viewChange(sortChange(search, column)))
            }
          />
          <ListPagination
            page={page}
            pageCount={pageCount}
            summary={summary}
            renderPageLink={renderPageLink}
          />
        </>
      ) : (
        <p className="type-body-md m-0 text-muted">{emptyMessage}</p>
      )}
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
