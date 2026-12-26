import { hasTemporaryDecision, readDecision } from '@/config/personalization';

const languageKey = 'i18nextLng';

function canSaveLanguage() {
  return !hasTemporaryDecision() && readDecision() === 'accepted';
}

// The language detector i18next reads the saved language from and writes it to.
// It calls both methods at startup, before the prompt can render.
export const languagePreference = {
  name: 'preference',
  lookup() {
    if (!canSaveLanguage()) {
      forgetLanguage();
      return undefined;
    }
    try {
      return window.localStorage.getItem(languageKey) ?? undefined;
    } catch {
      return undefined;
    }
  },
  cacheUserLanguage(language: string) {
    if (!canSaveLanguage()) return;
    try {
      window.localStorage.setItem(languageKey, language.split('-')[0]);
      // Withdrawal in another tab can race the check above.
      if (!canSaveLanguage()) forgetLanguage();
    } catch {
      // Avoid restoring an older language if the new value did not fit.
      forgetLanguage();
    }
  },
};

export function forgetLanguage() {
  try {
    window.localStorage.removeItem(languageKey);
  } catch {
    // When storage is blocked, the decision still gates future lookups.
  }
}
