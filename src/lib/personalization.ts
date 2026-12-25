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

export function readDecision(): Decision | null {
  if (pageDecision) return pageDecision;
  try {
    const value = window.localStorage.getItem(decisionKey);
    return value === 'accepted' || value === 'declined' ? value : null;
  } catch {
    return null;
  }
}

export function saveDecision(choice: Decision) {
  try {
    window.localStorage.setItem(decisionKey, choice);
    pageDecision = null;
  } catch {
    pageDecision = choice;
    // Storage can be full even when removing an old approval still works.
    if (choice === 'declined') {
      try {
        window.localStorage.removeItem(decisionKey);
      } catch {
        // Only this page can remember the refusal when access is blocked.
      }
    }
  }
  window.dispatchEvent(new Event(changed));
}
