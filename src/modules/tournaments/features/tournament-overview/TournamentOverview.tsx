import { useTranslation } from 'react-i18next';

import { useTournamentsPage } from '@/modules/tournaments/data-access/useTournamentsPage';
import { TournamentTable } from '@/modules/tournaments/ui/TournamentTable';
import { ListLoadError } from '@/shared/ui/ListLoadError';
import { ListTableSkeleton } from '@/shared/ui/ListTableSkeleton';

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
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const tournamentsPage = useTournamentsPage(locale);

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

  return <TournamentTable rows={tournamentsPage.data.rows} locale={locale} />;
}
