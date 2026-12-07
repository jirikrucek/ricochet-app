import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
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

afterEach(cleanup);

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
});
