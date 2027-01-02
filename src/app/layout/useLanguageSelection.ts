import type { i18n as I18n } from 'i18next';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import {
  languageMetadata,
  resolveSupportedLanguage,
  supportedLanguages,
  type SupportedLanguage,
} from '@/locales/languages';

export type LanguageOption = {
  value: SupportedLanguage;
  nativeName: string;
  countryCode: string;
};

// The language picked last, in any of the mounted selectors, so a file that
// arrives late can't undo a newer pick.
let latestPick: SupportedLanguage | undefined;

// The latest pick, once it failed to load. Shared by the selectors too, so the
// phone menu still shows it when the failure comes after the menu was closed.
let failedPick: SupportedLanguage | undefined;
const failedPickListeners = new Set<() => void>();

function subscribeToFailedPick(notify: () => void) {
  failedPickListeners.add(notify);
  return () => {
    failedPickListeners.delete(notify);
  };
}

function setFailedPick(language: SupportedLanguage | undefined) {
  failedPick = language;
  failedPickListeners.forEach((notify) => notify());
}

// Loads the language before changing to it: i18next on its own would change
// even when the file fails to load, and show English. `reloadResources` rather
// than `loadLanguages`, which never asks again for a file that failed once. Some
// browsers remember the failure too, and then only a page reload helps.
async function changeLanguageOnceLoaded(
  i18n: I18n,
  language: SupportedLanguage,
) {
  const isLoaded = () => i18n.hasResourceBundle(language, 'translation');
  if (!isLoaded()) {
    // An array, because i18next adds the fallback language to a plain string.
    await i18n.reloadResources([language]);
  }
  if (latestPick !== language) return;
  if (isLoaded()) {
    await i18n.changeLanguage(language);
  } else {
    setFailedPick(language);
  }
}

function dismissFailure() {
  setFailedPick(undefined);
}

export function useLanguageSelection() {
  const { i18n } = useTranslation();
  const selectedLanguage = resolveSupportedLanguage(
    i18n.resolvedLanguage ?? i18n.language,
  );

  const failedLanguage = useSyncExternalStore(
    subscribeToFailedPick,
    () => failedPick,
  );

  const options = useMemo<LanguageOption[]>(
    () =>
      supportedLanguages.map((language) => ({
        value: language,
        ...languageMetadata[language],
      })),
    [],
  );

  const onSelect = useCallback(
    (language: SupportedLanguage) => {
      latestPick = language;
      dismissFailure();
      if (language !== selectedLanguage) {
        void changeLanguageOnceLoaded(i18n, language);
      }
    },
    [i18n, selectedLanguage],
  );

  return {
    selectedLanguage,
    failedLanguage,
    options,
    onSelect,
    dismissFailure,
  };
}
