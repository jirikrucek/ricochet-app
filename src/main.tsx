import { createRoot } from 'react-dom/client';
import { AppProviders } from './app/AppProviders';
import { initSentry } from './lib/sentry';
import { router } from './router';
import i18n, { i18nReady } from './lib/i18n';
import './styles/globals.css';

initSentry(router);

// Rendering earlier would show English to a visitor whose language is loading.
void i18nReady.then(() => {
  const container = document.getElementById('root');

  if (!container) {
    throw new Error(i18n.t('errors.rootContainerNotFound'));
  }

  createRoot(container).render(<AppProviders router={router} />);
});
