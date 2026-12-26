const decisionKey = 'personalization';
export type Decision = 'accepted' | 'declined';

let pageDecision: Decision | null = null;

type DecisionListener = (decision: Decision) => void;
const saveListeners = new Set<DecisionListener>();

/** Runs `listener` after each decision made in this tab, not in another one. */
export function onDecisionSaved(listener: DecisionListener) {
  saveListeners.add(listener);
  return () => {
    saveListeners.delete(listener);
  };
}

export function subscribeToDecision(notify: () => void) {
  function onStorage({ key, newValue }: StorageEvent) {
    // Another tab saved a decision. It replaces the one kept on this page only
    // while it is still stored, since an event can arrive after a later choice.
    if (key === decisionKey && newValue && newValue === readStoredDecision()) {
      pageDecision = null;
    }
    notify();
  }
  const unsubscribe = onDecisionSaved(notify);
  window.addEventListener('storage', onStorage);
  return () => {
    unsubscribe();
    window.removeEventListener('storage', onStorage);
  };
}

export function hasTemporaryDecision() {
  return pageDecision !== null;
}

export function readDecision(): Decision | null {
  return pageDecision ?? readStoredDecision();
}

function readStoredDecision(): Decision | null {
  try {
    const value = window.localStorage.getItem(decisionKey);
    return value === 'accepted' || value === 'declined' ? value : null;
  } catch {
    return null;
  }
}

// Only the consent UI in src/app/ may record a choice (eslint.config.mjs).
export function saveDecision(choice: Decision) {
  try {
    window.localStorage.setItem(decisionKey, choice);
    pageDecision = null;
  } catch {
    pageDecision = choice;
    if (choice === 'declined') removeStoredDecision();
  }
  saveListeners.forEach((listener) => listener(choice));
}

// Storage can be full even when removing an old approval still works.
function removeStoredDecision() {
  try {
    window.localStorage.removeItem(decisionKey);
  } catch {
    // When storage is blocked, the decision kept on this page still applies.
  }
}
