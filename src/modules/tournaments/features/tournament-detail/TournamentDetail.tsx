import { getRouteApi, Link, useLocation } from '@tanstack/react-router';
import { ArrowLeftIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useTournament } from '@/modules/tournaments/data-access/useTournament';
import { parseTournamentId } from '@/modules/tournaments/domain/utils/parseTournamentId';
import { readOverviewReturn } from '@/modules/tournaments/domain/utils/overviewReturn';
import { inlineLinkClassName } from '@/modules/tournaments/ui/inlineLinkClassName';
import { TournamentFacts } from '@/modules/tournaments/ui/TournamentFacts';
import { ListLoadError } from '@/shared/ui/ListLoadError';

const routeApi = getRouteApi('/tournaments/$tournamentId');

export function TournamentDetail() {
  const { t } = useTranslation();
  const { tournamentId } = routeApi.useParams();
  const id = parseTournamentId(tournamentId);
  const historyState = useLocation({ select: ({ state }) => state });

  return (
    <div className="flex flex-col items-start gap-lg">
      <Link
        to="/tournaments"
        search={readOverviewReturn(historyState)}
        className={`type-body-sm inline-flex items-center gap-xs ${inlineLinkClassName}`}
      >
        <ArrowLeftIcon aria-hidden="true" className="size-base shrink-0" />
        {t('tournamentDetail.back')}
      </Link>
      {id === undefined ? (
        <Heading>{t('tournamentDetail.missing')}</Heading>
      ) : (
        <StoredTournament id={id} />
      )}
    </div>
  );
}

function StoredTournament({ id }: { id: number }) {
  const { t, i18n } = useTranslation();
  const tournament = useTournament(id);

  if (tournament.isPending) {
    return <LoadingTournament />;
  }

  if (tournament.isError) {
    return (
      <ListLoadError
        message={t('tournamentDetail.error.message')}
        isRetrying={tournament.isFetching}
        onRetry={() => void tournament.refetch()}
      />
    );
  }

  if (tournament.data === null) {
    return <Heading>{t('tournamentDetail.missing')}</Heading>;
  }

  return (
    <>
      <Heading>{tournament.data.name}</Heading>
      <TournamentFacts
        tournament={tournament.data}
        locale={i18n.resolvedLanguage ?? i18n.language}
      />
    </>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <h1 className="type-display-xl m-0 max-w-full wrap-break-word text-ink">
      {children}
    </h1>
  );
}

function LoadingTournament() {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-label={t('tournamentDetail.loading')}
      className="flex w-full max-w-xs flex-col gap-base"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="h-lg animate-pulse rounded-xs bg-surface-strong"
        />
      ))}
    </div>
  );
}
