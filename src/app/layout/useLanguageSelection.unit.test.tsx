import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import type { BackendModule, ReadCallback, ResourceKey } from 'i18next';
import type { PropsWithChildren } from 'react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import appI18n from '@/lib/i18n';
import { LanguageSelect } from './LanguageSelect';
import { useLanguageSelection } from './useLanguageSelection';

let i18n: typeof appI18n;

function Provider({ children }: PropsWithChildren) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

function renderSelection() {
  return renderHook(useLanguageSelection, { wrapper: Provider });
}

beforeEach(async () => {
  i18n = appI18n.cloneInstance({ lng: 'en' });
  await i18n.changeLanguage('en');
});

afterEach(() => {
  // The selectors share a failed pick, so a later test would show its message.
  const { result } = renderSelection();
  act(() => result.current.dismissFailure());
  cleanup();
  vi.restoreAllMocks();
  // The clones share the app's texts, so a later test would find them loaded.
  // Not removeResourceBundle, which also stops i18next loading any other.
  for (const language of Object.keys(appI18n.store.data)) {
    if (language !== 'en') delete appI18n.store.data[language];
  }
});

// Holds back the next language file until the test lets it arrive or fail.
function holdNextLoad() {
  let answer: ReadCallback;
  const backend = i18n.services.backendConnector.backend as BackendModule;
  vi.spyOn(backend, 'read').mockImplementationOnce(
    (_language, _namespace, callback) => {
      answer = callback;
    },
  );
  return {
    arrive: (texts: ResourceKey) => act(async () => answer(null, texts)),
    fail: () => act(async () => answer(new TypeError('Failed to fetch'), null)),
  };
}

describe('useLanguageSelection', () => {
  it('resolves the active language as the initial selection', async () => {
    await i18n.changeLanguage('de');

    expect(renderSelection().result.current.selectedLanguage).toBe('de');
  });

  it('falls back to the default language when the active language is unsupported', async () => {
    await i18n.changeLanguage('fr');

    expect(renderSelection().result.current.selectedLanguage).toBe('en');
  });

  it('lists every supported language with its display metadata', () => {
    expect(renderSelection().result.current.options).toEqual([
      { value: 'en', nativeName: 'English', countryCode: 'gb' },
      { value: 'cs', nativeName: 'Čeština', countryCode: 'cz' },
      { value: 'de', nativeName: 'Deutsch', countryCode: 'de' },
      { value: 'pl', nativeName: 'Polski', countryCode: 'pl' },
      { value: 'nl', nativeName: 'Nederlands', countryCode: 'nl' },
      { value: 'hu', nativeName: 'Magyar', countryCode: 'hu' },
    ]);
  });

  it('keeps both mounted selectors in sync through i18next', async () => {
    render(
      <>
        <LanguageSelect id="desktop-language" />
        <LanguageSelect id="mobile-language" />
      </>,
      { wrapper: Provider },
    );

    const [desktop, mobile] = screen.getAllByRole('combobox', {
      name: 'Language',
    });
    expect(desktop?.textContent).toContain('English');
    expect(mobile?.textContent).toContain('English');

    function choose(selector: HTMLElement, name: string) {
      fireEvent.click(selector);
      const option = screen.getByRole('option', { name });
      fireEvent.mouseMove(option);
      fireEvent.click(option);
    }

    choose(mobile!, 'Deutsch');
    await waitFor(() => {
      expect(desktop?.textContent).toContain('Deutsch');
      expect(mobile?.textContent).toContain('Deutsch');
    });
    expect(i18n.resolvedLanguage).toBe('de');

    choose(desktop!, 'English');
    await waitFor(() => {
      expect(desktop?.textContent).toContain('English');
      expect(mobile?.textContent).toContain('English');
    });
    expect(i18n.resolvedLanguage).toBe('en');
  });

  it('does not call changeLanguage when selecting the already-active language', () => {
    const changeLanguage = vi.spyOn(i18n, 'changeLanguage');
    const { result } = renderSelection();

    act(() => result.current.onSelect('en'));

    expect(changeLanguage).not.toHaveBeenCalled();
  });

  it('keeps the current language until the picked one has loaded', async () => {
    const german = holdNextLoad();
    const { result } = renderSelection();

    act(() => result.current.onSelect('de'));
    expect(result.current.selectedLanguage).toBe('en');
    expect(i18n.t('nav.players')).toBe('Players');

    await german.arrive({ nav: { players: 'Spieler' } });
    expect(result.current.selectedLanguage).toBe('de');
    expect(i18n.t('nav.players')).toBe('Spieler');
  });

  it('keeps the current language when the picked one fails to load, and loads it on the next pick', async () => {
    await i18n.changeLanguage('cs');
    const german = holdNextLoad();
    const { result } = renderSelection();

    act(() => result.current.onSelect('de'));
    await german.fail();
    expect(result.current.selectedLanguage).toBe('cs');
    expect(i18n.t('nav.players')).toBe('Hráči');

    act(() => result.current.onSelect('de'));
    await waitFor(() => expect(result.current.selectedLanguage).toBe('de'));
    expect(i18n.t('nav.players')).toBe('Spieler');
  });

  it.each(['cs', 'en'] as const)(
    'keeps the newer pick (%s) when an older one arrives late',
    async (newer) => {
      const german = holdNextLoad();
      const desktop = renderSelection();
      const mobile = renderSelection();

      act(() => desktop.result.current.onSelect('de'));
      act(() => mobile.result.current.onSelect(newer));
      await waitFor(() =>
        expect(mobile.result.current.selectedLanguage).toBe(newer),
      );
      await german.arrive({ nav: { players: 'Spieler' } });

      expect(desktop.result.current.selectedLanguage).toBe(newer);
      expect(mobile.result.current.selectedLanguage).toBe(newer);
    },
  );

  it('reports no failed pick when an older one fails after a newer pick', async () => {
    const german = holdNextLoad();
    const { result } = renderSelection();

    act(() => result.current.onSelect('de'));
    act(() => result.current.onSelect('cs'));
    await waitFor(() => expect(result.current.selectedLanguage).toBe('cs'));
    await german.fail();

    expect(result.current.failedLanguage).toBeUndefined();
  });

  it('shows a failed pick in a selector mounted after the failure', async () => {
    const german = holdNextLoad();
    const { result, unmount } = renderSelection();
    act(() => result.current.onSelect('de'));
    unmount();
    await german.fail();

    render(<LanguageSelect />, { wrapper: Provider });

    expect(screen.getByRole('alert').textContent).toContain(
      "Deutsch couldn't be loaded.",
    );
  });
});
