import {
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type RefObject,
} from 'react';
import { useTranslation } from 'react-i18next';

import {
  hasTemporaryDecision,
  readDecision,
  subscribeToDecision,
  saveDecision,
  type Decision,
} from '@/config/personalization';
import { Button } from '@/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/ui/sheet';

/**
 * Asks for a decision until there is one. A choice removes the prompt and the
 * button that had focus, so focus moves to the content that follows it.
 */
export function CookiePrompt({
  contentRef,
}: {
  contentRef: RefObject<HTMLElement | null>;
}) {
  const { t } = useTranslation();
  const decision = useSyncExternalStore(subscribeToDecision, readDecision);
  const temporary = useSyncExternalStore(
    subscribeToDecision,
    hasTemporaryDecision,
  );

  if (temporary) {
    return (
      <p
        role="status"
        className="type-body-sm mx-auto max-w-app-shell px-base py-md"
      >
        {t('cookies.unavailable')}
      </p>
    );
  }
  if (decision) return null;

  return (
    <section
      aria-label={t('cookies.label')}
      className="border-b border-hairline bg-accent px-base py-md"
    >
      <div className="mx-auto flex max-w-app-shell flex-wrap items-center justify-between gap-sm">
        <div className="type-body-sm">
          <p>{t('cookies.prompt')}</p>
          <CookiePolicy
            finalFocus={() => (readDecision() ? contentRef.current : true)}
          />
        </div>
        <DecisionButtons onChoose={() => contentRef.current?.focus()} />
      </div>
    </section>
  );
}

/** The link to the policy, and the sheet it opens. */
export function CookiePolicy({
  finalFocus,
}: Pick<ComponentProps<typeof SheetContent>, 'finalFocus'>) {
  const { t } = useTranslation();
  const decision = useSyncExternalStore(subscribeToDecision, readDecision);
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="link" className="px-0 text-foreground underline" />
        }
      >
        {t('cookies.title')}
      </SheetTrigger>
      <SheetContent
        closeLabel={t('cookies.close')}
        className="overflow-y-auto p-base"
        finalFocus={finalFocus}
      >
        <SheetTitle className="pe-xl">{t('cookies.title')}</SheetTitle>
        <h2 className="type-title-sm">{t('cookies.technicalTitle')}</h2>
        <p>
          <strong>{t('cookies.technicalLabel')}</strong>{' '}
          {t('cookies.technical')}
        </p>
        <p>
          <strong>{t('cookies.reloadLabel')}</strong> {t('cookies.reload')}
        </p>
        <p>
          <strong>{t('cookies.sentryLabel')}</strong> {t('cookies.sentry')}
        </p>
        <h2 className="type-title-sm">{t('cookies.preferenceTitle')}</h2>
        <p>
          <strong>{t('cookies.preferenceLabel')}</strong>{' '}
          {t('cookies.preference')}
        </p>
        <p>{t('cookies.unavailable')}</p>
        {decision && <p>{t(`cookies.${decision}`)}</p>}
        <DecisionButtons onChoose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function DecisionButtons({ onChoose }: { onChoose: () => void }) {
  const { t } = useTranslation();

  function choose(choice: Decision) {
    saveDecision(choice);
    onChoose();
  }

  return (
    <div className="flex flex-wrap gap-sm">
      <Button variant="outline" onClick={() => choose('accepted')}>
        {t('cookies.accept')}
      </Button>
      <Button variant="outline" onClick={() => choose('declined')}>
        {t('cookies.decline')}
      </Button>
    </div>
  );
}
