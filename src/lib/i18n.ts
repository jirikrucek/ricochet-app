import i18n, { type BackendModule } from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import { onDecisionSaved } from '@/config/personalization';
import {
  defaultLanguage,
  resolveSupportedLanguage,
  supportedLanguages,
} from '@/locales/languages';
import { bundledResources, translationLoaders } from '@/locales/resources';

import { forgetLanguage, languagePreference } from './languagePreference';

const detector = new LanguageDetector();
detector.addDetector(languagePreference);

// i18next asks it only for a supported language whose texts aren't bundled. When
// the file fails to load, i18next shows the fallback language instead.
const translationBackend: BackendModule = {
  type: 'backend',
  callbackApi: true,
  init() {},
  read(language, _namespace, callback) {
    translationLoaders[language as keyof typeof translationLoaders]().then(
      (module) => callback(null, module.default),
      (error: Error) => callback(error, null),
    );
  },
};

// The page language names the language the interface is shown in, so screen
// readers, browser translation and `:lang()` rules treat the text as it is.
// The tab title follows the same language. Register before init so the handler
// runs for the detected language as well as later changes.
i18n.on('languageChanged', () => {
  document.documentElement.lang = resolveSupportedLanguage(
    i18n.resolvedLanguage,
  );
  document.title = i18n.t('app.title');
});

/** Resolves once the visitor's language is loaded, or has failed to load. */
export const i18nReady = i18n
  .use(detector)
  .use(translationBackend)
  .use(initReactI18next)
  .init({
    resources: bundledResources,
    partialBundledLanguages: true,
    fallbackLng: defaultLanguage,
    supportedLngs: supportedLanguages,
    load: 'languageOnly',
    interpolation: {
      // React escapes text and attributes itself, and this relies on that: revisit
      // it before an interpolated string reaches <Trans> with HTML,
      // dangerouslySetInnerHTML or innerHTML.
      escapeValue: false,
    },
    detection: {
      order: [languagePreference.name, 'navigator'],
      caches: [languagePreference.name],
    },
  });

// Approval saves the language on screen, or the visitor's own when that failed to
// load and English stands in for it. Withdrawal removes the saved one.
onDecisionSaved((decision) => {
  if (decision === 'declined') {
    forgetLanguage();
  } else if (i18n.language) {
    languagePreference.cacheUserLanguage(i18n.language);
  }
});

export default i18n;
