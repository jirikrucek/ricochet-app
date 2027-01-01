import type { ReactNode } from 'react';
import { ExternalLinkIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { TournamentDetail } from '@/modules/tournaments/domain/types/tournamentDetail';
import { formatTournamentDates } from '@/modules/tournaments/domain/utils/formatTournamentDates';
import { Flag } from '@/shared/ui/Flag';
import { inlineLinkClassName } from './inlineLinkClassName';

// When and where a tournament takes place.
export function TournamentFacts({
  tournament,
  locale,
}: {
  tournament: TournamentDetail;
  locale: string;
}) {
  const { t } = useTranslation();

  return (
    <dl className="m-0 flex max-w-full flex-col gap-base">
      <Fact label={t('tournamentDetail.date')}>
        {formatTournamentDates(tournament, locale)}
      </Fact>
      <Fact label={t('tournamentDetail.venue')}>
        <a
          href={tournament.venueMapUrl}
          target="_blank"
          rel="noreferrer"
          className={inlineLinkClassName}
        >
          {tournament.venueName}
          <ExternalLinkIcon
            aria-hidden="true"
            className="ml-xs inline size-base align-text-bottom"
          />
          <span className="sr-only"> ({t('tournamentDetail.opensMap')})</span>
        </a>
      </Fact>
      <Fact label={t('tournamentDetail.country')}>
        <span className="inline-flex items-center gap-sm">
          <Flag
            countryCode={tournament.hostCountry}
            aria-hidden="true"
            className="size-base shrink-0"
          />
          {t(`countries.${tournament.hostCountry}`)}
        </span>
      </Fact>
    </dl>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-xxs">
      <dt className="type-caption text-muted">{label}</dt>
      <dd className="type-body-md m-0 wrap-break-word text-ink">{children}</dd>
    </div>
  );
}
