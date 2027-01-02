import { getRouteApi, Link, useLocation } from '@tanstack/react-router';
import { ArrowLeftIcon } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { useTournament } from '@/modules/tournaments/data-access/useTournament';
import { useTournamentResults } from '@/modules/tournaments/data-access/useTournamentResults';
import type { TournamentResult } from '@/modules/tournaments/domain/types/tournamentResult';
import { parseTournamentId } from '@/modules/tournaments/domain/utils/parseTournamentId';
import { readOverviewReturn } from '@/modules/tournaments/domain/utils/overviewReturn';
import { inlineLinkClassName } from '@/modules/tournaments/ui/inlineLinkClassName';
import { TournamentFacts } from '@/modules/tournaments/ui/TournamentFacts';
import { TournamentResultTable } from '@/modules/tournaments/ui/TournamentResultTable';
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
  // Asked for together with the tournament, so the results don't wait for it.
  const results = useTournamentResults(id);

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
      {results.data && <Results results={results.data} />}
    </>
  );
}

function Results({ results }: { results: TournamentResult[] }) {
  const { t } = useTranslation();
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex w-full flex-col gap-base"
    >
      <h2 id={headingId} className="type-display-sm m-0 text-ink">
        {t('tournamentDetail.results.heading')}
      </h2>
      {results.length === 0 ? (
        <p className="type-body-md m-0 text-ink">
          {t('tournamentDetail.results.empty')}
        </p>
      ) : (
        <TournamentResultTable labelledBy={headingId} results={results} />
      )}
    </section>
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
