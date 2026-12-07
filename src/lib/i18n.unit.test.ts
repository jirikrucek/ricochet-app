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
  return (await import('./i18n')).default;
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
