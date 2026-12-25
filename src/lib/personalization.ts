const languageKey = 'i18nextLng';
const decisionKey = 'personalization';
export type Decision = 'accepted' | 'declined';

let pageDecision: Decision | null = null;

const changed = 'personalizationchange';

export function subscribeToDecision(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener('storage', notify);
  };
}

export function hasTemporaryDecision() {
  return pageDecision !== null;
}

export function readDecision(): Decision | null {
  if (pageDecision) return pageDecision;
  try {
    const value = window.localStorage.getItem(decisionKey);
    return value === 'accepted' || value === 'declined' ? value : null;
  } catch {
    return null;
  }
}

export function saveDecision(choice: Decision, currentLanguage?: string) {
  try {
    window.localStorage.setItem(decisionKey, choice);
    pageDecision = null;
  } catch {
    pageDecision = choice;
    // Storage can be full even when removing an old approval still works.
    if (choice === 'declined') removeStoredValue(decisionKey);
  }
  if (choice === 'declined') {
    removeStoredValue(languageKey);
  } else if (currentLanguage) {
    languagePreference.cacheUserLanguage(currentLanguage);
  }
  window.dispatchEvent(new Event(changed));
}

function removeStoredValue(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // When storage is blocked, the decision still gates future lookups.
  }
}

function canSaveLanguage() {
  return !hasTemporaryDecision() && readDecision() === 'accepted';
}

// i18next calls both methods at startup, before the prompt can render.
export const languagePreference = {
  name: 'preference',
  lookup() {
    if (!canSaveLanguage()) {
      removeStoredValue(languageKey);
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
      if (!canSaveLanguage()) removeStoredValue(languageKey);
    } catch {
      // Avoid restoring an older language if the new value did not fit.
      removeStoredValue(languageKey);
    }
  },
};
