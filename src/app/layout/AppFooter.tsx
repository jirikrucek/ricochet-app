import { useTranslation } from 'react-i18next';

import { CookiePolicy } from './CookiePolicy';

export function AppFooter() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-hairline bg-canvas px-base py-lg">
      <div className="type-caption-sm mx-auto flex max-w-app-shell flex-wrap items-center justify-between gap-sm text-muted">
        <span>{t('footer.legal', { year })}</span>
        <CookiePolicy inFooter />
      </div>
    </footer>
  );
}
