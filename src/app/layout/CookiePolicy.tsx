import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import {
  hasTemporaryDecision,
  readDecision,
  subscribeToDecision,
  saveDecision,
  type Decision,
} from '@/lib/personalization';
import { Button } from '@/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/ui/sheet';

export function CookiePolicy({ inFooter = false }: { inFooter?: boolean }) {
  const { t, i18n } = useTranslation();
  const decision = useSyncExternalStore(subscribeToDecision, readDecision);
  const temporary = useSyncExternalStore(
    subscribeToDecision,
    hasTemporaryDecision,
  );
  const [open, setOpen] = useState(false);

  if (!inFooter && decision) {
    return temporary ? (
      <p
        role="status"
        className="type-body-sm mx-auto max-w-app-shell px-base py-md"
      >
        {t('cookies.unavailable')}
      </p>
    ) : null;
  }

  function choose(choice: Decision) {
    saveDecision(choice, i18n.resolvedLanguage);
    setOpen(false);
  }

  const actions = (
    <div className="flex flex-wrap gap-sm">
      <Button variant="outline" onClick={() => choose('accepted')}>
        {t('cookies.accept')}
      </Button>
      <Button variant="outline" onClick={() => choose('declined')}>
        {t('cookies.decline')}
      </Button>
    </div>
  );

  const trigger = (
    <SheetTrigger
      render={
        <Button variant="link" className="px-0 text-foreground underline" />
      }
    >
      {t('cookies.title')}
    </SheetTrigger>
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {inFooter ? (
        trigger
      ) : (
        <section
          aria-label={t('cookies.label')}
          className="border-b border-hairline bg-accent px-base py-md"
        >
          <div className="mx-auto flex max-w-app-shell flex-wrap items-center justify-between gap-sm">
            <div className="type-body-sm">
              <p>{t('cookies.prompt')}</p>
              {trigger}
            </div>
            {actions}
          </div>
        </section>
      )}
      <SheetContent
        closeLabel={t('cookies.close')}
        className="overflow-y-auto p-base"
      >
        <SheetTitle className="pe-xl">{t('cookies.title')}</SheetTitle>
        <h2 className="type-title-sm">{t('cookies.technicalTitle')}</h2>
        <p>{t('cookies.technical')}</p>
        <p>{t('cookies.reload')}</p>
        <h2 className="type-title-sm">{t('cookies.preferenceTitle')}</h2>
        <p>{t('cookies.preference')}</p>
        <p>{t('cookies.unavailable')}</p>
        {decision && (
          <p>
            {t(
              decision === 'accepted' ? 'cookies.accepted' : 'cookies.declined',
            )}
          </p>
        )}
        {actions}
      </SheetContent>
    </Sheet>
  );
}
