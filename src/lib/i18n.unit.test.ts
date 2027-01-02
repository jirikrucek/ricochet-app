// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A fresh module per test, because importing `./i18n` is what starts i18next
// and detects the browser language.
async function loadI18n(browserLanguage: string) {
  vi.resetModules();
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(
    browserLanguage,
  );
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue([
    browserLanguage,
  ]);
  const { default: i18n, i18nReady } = await import('./i18n');
  await i18nReady;
  return i18n;
}

describe('i18n document language and title', () => {
  beforeEach(() => {
    window.localStorage.clear();
    // Not `en`, so a test can't pass on the value `index.html` starts with.
    document.documentElement.lang = '';
    document.title = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is the detected language, without its region', async () => {
    await loadI18n('cs-CZ');

    expect(document.documentElement.lang).toBe('cs');
    expect(document.title).toBe('Aplikace Ricochet');
  });

  it('is en when the detected language is not supported', async () => {
    await loadI18n('fr-FR');

    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Ricochet App');
  });

  it('follows every language change', async () => {
    const i18n = await loadI18n('en-GB');

    await i18n.changeLanguage('de');
    expect(document.documentElement.lang).toBe('de');

    await i18n.changeLanguage('hu');
    expect(document.documentElement.lang).toBe('hu');
    expect(document.title).toBe('Ricochet alkalmazás');
  });
});

describe('i18n language loading', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
    document.title = '';
  });

  afterEach(() => {
    vi.doUnmock('@/locales/cs');
    vi.restoreAllMocks();
  });

  it('has the texts of the detected language, and of no other but English, once ready', async () => {
    const i18n = await loadI18n('cs-CZ');

    expect(i18n.t('nav.players')).toBe('Hráči');
    expect(Object.keys(i18n.store.data).sort()).toEqual(['cs', 'en']);
  });

  it('shows English when the detected language fails to load', async () => {
    vi.doMock('@/locales/cs', () => {
      throw new TypeError('Failed to fetch dynamically imported module');
    });

    const i18n = await loadI18n('cs-CZ');

    expect(i18n.t('nav.players')).toBe('Players');
    expect(i18n.resolvedLanguage).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Ricochet App');
  });

  it("saves the visitor's language on acceptance, not the English shown because it failed to load", async () => {
    vi.doMock('@/locales/cs', () => {
      throw new TypeError('Failed to fetch dynamically imported module');
    });
    await loadI18n('cs-CZ');
    const { saveDecision } = await import('@/config/personalization');

    saveDecision('accepted');

    expect(localStorage.getItem('i18nextLng')).toBe('cs');
  });
});

describe('i18n language preference', () => {
  beforeEach(() => {
    vi.resetModules();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([null, 'invalid'])(
    'ignores a legacy preference (%s) and never reads or caches a language without permission',
    async (value) => {
      localStorage.setItem('i18nextLng', 'de');
      vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
      vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US');
      if (value) localStorage.setItem('personalization', value);
      const get = vi.spyOn(Storage.prototype, 'getItem');
      const set = vi.spyOn(Storage.prototype, 'setItem');
      const { default: i18n } = await import('./i18n');
      expect(i18n.resolvedLanguage).toBe('en');
      await i18n.changeLanguage('cs');
      expect(i18n.resolvedLanguage).toBe('cs');
      expect(get).not.toHaveBeenCalledWith('i18nextLng');
      expect(set).not.toHaveBeenCalledWith('i18nextLng', expect.any(String));
      expect(localStorage.getItem('i18nextLng')).toBeNull();
    },
  );

  it('keeps decisions on the page and allows switching when storage is blocked', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    const { default: i18n } = await import('./i18n');
    const { readDecision, saveDecision } =
      await import('@/config/personalization');
    saveDecision('accepted');
    await i18n.changeLanguage('pl');
    expect(i18n.resolvedLanguage).toBe('pl');
    expect(readDecision()).toBe('accepted');
  });

  it('does not persist language after a failed acceptance write', async () => {
    const { default: i18n } = await import('./i18n');
    const { saveDecision } = await import('@/config/personalization');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    saveDecision('accepted');
    await i18n.changeLanguage('de');
    expect(localStorage.getItem('i18nextLng')).toBeNull();
  });

  it('keeps refusal when another selection is made and never looks up a saved language', async () => {
    localStorage.setItem('personalization', 'declined');
    const set = vi.spyOn(Storage.prototype, 'setItem');
    const get = vi.spyOn(Storage.prototype, 'getItem');
    const { default: i18n } = await import('./i18n');
    await i18n.changeLanguage('de');
    expect(get).not.toHaveBeenCalledWith('i18nextLng');
    expect(localStorage.getItem('i18nextLng')).toBeNull();
    expect(set).not.toHaveBeenCalledWith('i18nextLng', expect.any(String));
    expect(localStorage.getItem('personalization')).toBe('declined');
  });

  it('removes the saved language even if the browser refuses to save the withdrawal', async () => {
    const { default: i18n } = await import('./i18n');
    const { saveDecision } = await import('@/config/personalization');
    saveDecision('accepted');
    expect(localStorage.getItem('i18nextLng')).toBe(i18n.resolvedLanguage);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    saveDecision('declined');
    expect(localStorage.getItem('i18nextLng')).toBeNull();
  });

  it('saves the active language on acceptance and tracks later changes', async () => {
    const { default: i18n } = await import('./i18n');
    const { saveDecision } = await import('@/config/personalization');
    saveDecision('declined');
    await i18n.changeLanguage('de');
    saveDecision('accepted');
    expect(localStorage.getItem('i18nextLng')).toBe('de');
    await i18n.changeLanguage('cs');
    expect(localStorage.getItem('i18nextLng')).toBe('cs');
  });

  it('removes just the saved language on withdrawal and leaves the screen alone', async () => {
    const { default: i18n } = await import('./i18n');
    const { saveDecision } = await import('@/config/personalization');
    localStorage.setItem('other', 'unrelated');
    saveDecision('accepted');
    await i18n.changeLanguage('de');
    expect(localStorage.getItem('i18nextLng')).toBe('de');
    saveDecision('declined');
    expect(i18n.resolvedLanguage).toBe('de');
    expect(localStorage.getItem('i18nextLng')).toBeNull();
    expect(localStorage.getItem('other')).toBe('unrelated');
    await i18n.changeLanguage('cs');
    expect(localStorage.getItem('i18nextLng')).toBeNull();
  });

  it('removes a preference when another tab withdraws during a language write', async () => {
    const { default: i18n } = await import('./i18n');
    const { saveDecision } = await import('@/config/personalization');
    saveDecision('accepted');
    const write = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(
      (key, value) => {
        write.call(localStorage, 'personalization', 'declined');
        localStorage.removeItem('i18nextLng');
        write.call(localStorage, key, value);
      },
    );
    await i18n.changeLanguage('de');
    expect(localStorage.getItem('i18nextLng')).toBeNull();
  });

  it('removes the previous language if storage rejects a language update after approval', async () => {
    const { default: i18n } = await import('./i18n');
    const { saveDecision } = await import('@/config/personalization');
    saveDecision('accepted');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    await i18n.changeLanguage('de');
    expect(i18n.resolvedLanguage).toBe('de');
    expect(localStorage.getItem('personalization')).toBe('accepted');
    expect(localStorage.getItem('i18nextLng')).toBeNull();
  });
});
