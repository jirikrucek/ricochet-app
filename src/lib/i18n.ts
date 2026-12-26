import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import { onDecisionSaved } from '@/config/personalization';
import {
  defaultLanguage,
  resolveSupportedLanguage,
  supportedLanguages,
} from '@/locales/languages';
import { resources } from '@/locales/resources';

import { forgetLanguage, languagePreference } from './languagePreference';

const detector = new LanguageDetector();
detector.addDetector(languagePreference);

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

void i18n
  .use(detector)
  .use(initReactI18next)
  .init({
    resources,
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

// Approval saves the language on screen, and withdrawal removes the saved one.
onDecisionSaved((decision) => {
  if (decision === 'declined') {
    forgetLanguage();
  } else if (i18n.resolvedLanguage) {
    languagePreference.cacheUserLanguage(i18n.resolvedLanguage);
  }
});

export default i18n;
