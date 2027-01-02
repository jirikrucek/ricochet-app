import { useTranslation } from 'react-i18next';

import { languageMetadata, type SupportedLanguage } from '@/locales/languages';
import { Button } from '@/ui/button';

// Tells the visitor that the language they picked couldn't load. It floats below
// the nav bar's selector, which shows from the tablet width up, and takes its own
// space below the phone menu's. Not a Popover, whose portal would show the hidden
// nav bar selector's message on a phone. The failure reaches Sentry through Vite's
// preload error (docs/standards/observability-standard.md).
export function LanguageLoadError({
  language,
  onClose,
}: {
  language: SupportedLanguage;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div
      role="alert"
      className="type-body-sm flex flex-col items-start gap-sm text-popover-foreground tablet:absolute tablet:top-full tablet:right-0 tablet:mt-xs tablet:w-xs tablet:rounded-lg tablet:bg-popover tablet:p-md tablet:shadow-md tablet:ring-1 tablet:ring-foreground/10"
    >
      <p>
        {t('languageLoadError.message', {
          language: languageMetadata[language].nativeName,
        })}
      </p>
      <div className="flex flex-wrap gap-sm">
        <Button variant="outline" onClick={() => window.location.reload()}>
          {t('errors.reload')}
        </Button>
        <Button variant="outline" onClick={onClose}>
          {t('languageLoadError.close')}
        </Button>
      </div>
    </div>
  );
}
