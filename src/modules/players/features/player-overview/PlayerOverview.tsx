import {
  getRouteApi,
  Link,
  useLocation,
  useRouter,
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { itemsPerPage } from '@/config/pagination';
import type { Nationality } from '@/modules/players/domain/types/player';
import type { PlayerOverviewPage } from '@/modules/players/domain/types/playerOverviewPage';
import type {
  PlayerFilters as PlayerFilterValues,
  PlayerOverviewView,
  PlayerSort,
} from '@/modules/players/domain/types/playerOverviewSearch';
import { usePlayerNationalities } from '@/modules/players/data-access/usePlayerNationalities';
import { usePlayersPage } from '@/modules/players/data-access/usePlayersPage';
import { PlayerFilters } from '@/modules/players/ui/PlayerFilters';
import { PlayerTable } from '@/modules/players/ui/PlayerTable';
import type { FilterLinkProps } from '@/shared/ui/list-filters/ListFilters';
import { ListLoadError } from '@/shared/ui/ListLoadError';
import { ListPagination } from '@/shared/ui/ListPagination';
import { ListTableSkeleton } from '@/shared/ui/ListTableSkeleton';
import { pageBounds } from '@/shared/ui/pageRange';
import { useCanonicalPage } from '@/shared/ui/useCanonicalPage';
import { useFilterAnnouncement } from '@/shared/ui/useFilterAnnouncement';
import { usePageChangeOrientation } from '@/shared/ui/usePageChangeOrientation';

const routeApi = getRouteApi('/players/');

// Each view change keeps the other search params and returns to page 1 in the
// same history entry. The route strips default values from the URL.
function viewChange(change: Partial<PlayerOverviewView>) {
  return {
    from: '/players/',
    to: '.',
    search: (previous: PlayerOverviewView) => ({
      ...previous,
      ...change,
      page: undefined,
    }),
  } as const;
}

// What activating a column's header changes: the sorted column reverses, and another one
// starts in its own first direction, which for points is the most first.
function sortChange(
  view: PlayerOverviewView,
  column: PlayerSort,
): Pick<PlayerOverviewView, 'sort' | 'direction'> {
  if (column === view.sort) {
    return {
      sort: column,
      direction: view.direction === 'asc' ? 'desc' : 'asc',
    };
  }
  return { sort: column, direction: column === 'points' ? 'desc' : 'asc' };
}

function PlayerFilterLink({
  change,
  ...props
}: FilterLinkProps<PlayerFilterValues>) {
  return <Link {...viewChange(change)} {...props} />;
}

function renderPageLink(page: number) {
  return (
    <Link
      from="/players/"
      to="."
      search={(previous) => ({ ...previous, page })}
    />
  );
}

export function PlayerOverview() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-lg">
      <h1 className="type-display-xl m-0 text-ink">{t('players.heading')}</h1>
      <PlayerOverviewContent />
    </div>
  );
}

function PlayerOverviewContent() {
  const { t, i18n } = useTranslation();
  const search = routeApi.useSearch();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const nationalities = usePlayerNationalities();
  const playersPage = usePlayersPage(search, locale);

  if (nationalities.isPending || playersPage.isPending) {
    return <ListTableSkeleton label={t('players.loading')} />;
  }

  if (nationalities.isError || playersPage.isError) {
    return (
      <ListLoadError
        message={t('players.error.message')}
        isRetrying={nationalities.isFetching || playersPage.isFetching}
        onRetry={() => {
          if (nationalities.isError) void nationalities.refetch();
          if (playersPage.isError) void playersPage.refetch();
        }}
      />
    );
  }

  return (
    <PlayerResults
      nationalities={nationalities.data}
      playersPage={playersPage.data}
      isShowingPreviousPage={playersPage.isPlaceholderData}
      locale={locale}
    />
  );
}

// The URL is the only view state (ADR 0032): this reads the validated search and
// turns every view change into one navigation. The rows come from the backend,
// and until those of a new view arrive, the previous ones stay on screen.
function PlayerResults({
  nationalities,
  playersPage,
  isShowingPreviousPage,
  locale,
}: {
  nationalities: Nationality[];
  playersPage: PlayerOverviewPage;
  isShowingPreviousPage: boolean;
  locale: string;
}) {
  const { t } = useTranslation();
  const search = routeApi.useSearch();
  const router = useRouter();
  const href = useLocation({ select: (location) => location.href });
  const { rows, total, page, pageCount } = playersPage;

  // Every player has a nationality, regardless of the applied filters.
  const isEmpty = nationalities.length === 0;
  const emptyMessage = t(isEmpty ? 'players.empty' : 'players.noMatch.message');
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

  function applyFilters(values: PlayerFilterValues) {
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
      <PlayerFilters
        nationalities={nationalities}
        locale={locale}
        values={{ nationality: search.nationality, sex: search.sex }}
        onApply={applyFilters}
        FilterLink={PlayerFilterLink}
        onUseFilterLink={filterResult.announceDestination}
        announcement={filterResult.announcement}
      />
      {hasRows ? (
        <>
          <PlayerTable
            tableRef={tableRef}
            captionRef={captionRef}
            rows={rows}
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
