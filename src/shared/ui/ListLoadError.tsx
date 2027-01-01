import { useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';

// The error state of a list, shown in place of its table, and of an item's page, shown
// in place of the item. Failures reach Sentry through the shared QueryCache.onError
// (docs/standards/observability-standard.md), so this only informs the visitor.
export function ListLoadError({
  message,
  isRetrying,
  onRetry,
}: {
  message: string;
  isRetrying: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div role="alert" className="flex flex-col items-start gap-base">
      <p className="type-body-md m-0 text-ink">{message}</p>
      <Button variant="outline" disabled={isRetrying} onClick={onRetry}>
        {t('listLoadError.retry')}
      </Button>
    </div>
  );
}
