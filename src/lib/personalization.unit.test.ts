// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
  localStorage.clear();
});

it('remembers the decision alone and treats unknown values as undecided', async () => {
  const { readDecision, saveDecision } = await import('./personalization');
  saveDecision('accepted');
  expect(localStorage.getItem('personalization')).toBe('accepted');
  localStorage.setItem('personalization', 'true');
  expect(readDecision()).toBeNull();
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
  const { readDecision, saveDecision } = await import('./personalization');
  saveDecision('accepted');
  await i18n.changeLanguage('pl');
  expect(i18n.resolvedLanguage).toBe('pl');
  expect(readDecision()).toBe('accepted');
});

it('does not persist language after a failed acceptance write', async () => {
  const { default: i18n } = await import('./i18n');
  const { saveDecision } = await import('./personalization');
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

it('clears the previous approval if the browser refuses to overwrite it', async () => {
  const { saveDecision } = await import('./personalization');
  localStorage.setItem('personalization', 'accepted');
  localStorage.setItem('i18nextLng', 'de');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  saveDecision('declined');
  expect(localStorage.getItem('personalization')).toBeNull();
  expect(localStorage.getItem('i18nextLng')).toBeNull();
});

it('saves the active language on acceptance and tracks later changes', async () => {
  const { default: i18n } = await import('./i18n');
  const { saveDecision } = await import('./personalization');
  saveDecision('declined');
  await i18n.changeLanguage('de');
  saveDecision('accepted', i18n.resolvedLanguage);
  expect(localStorage.getItem('i18nextLng')).toBe('de');
  await i18n.changeLanguage('cs');
  expect(localStorage.getItem('i18nextLng')).toBe('cs');
});

it('removes just the saved language on withdrawal and leaves the screen alone', async () => {
  const { default: i18n } = await import('./i18n');
  const { saveDecision } = await import('./personalization');
  localStorage.setItem('other', 'unrelated');
  saveDecision('accepted', 'en');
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
  const { saveDecision } = await import('./personalization');
  saveDecision('accepted', 'en');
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

it('treats a blocked withdrawal as page-only even when an old approval survives', async () => {
  const { saveDecision, readDecision, hasTemporaryDecision } =
    await import('./personalization');
  saveDecision('accepted', 'de');
  const blocked = vi
    .spyOn(window, 'localStorage', 'get')
    .mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
  saveDecision('declined');
  blocked.mockRestore();
  expect(readDecision()).toBe('declined');
  expect(hasTemporaryDecision()).toBe(true);
  vi.resetModules();
  expect((await import('./personalization')).readDecision()).toBe('accepted');
});

it('removes the previous language if storage rejects a language update after approval', async () => {
  const { default: i18n } = await import('./i18n');
  const { saveDecision } = await import('./personalization');
  saveDecision('accepted', 'cs');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  await i18n.changeLanguage('de');
  expect(i18n.resolvedLanguage).toBe('de');
  expect(localStorage.getItem('personalization')).toBe('accepted');
  expect(localStorage.getItem('i18nextLng')).toBeNull();
});

it('gives way to a later decision another tab saved', async () => {
  const {
    hasTemporaryDecision,
    readDecision,
    saveDecision,
    subscribeToDecision,
  } = await import('./personalization');
  const notify = vi.fn();
  const unsubscribe = subscribeToDecision(notify);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  saveDecision('accepted');
  window.dispatchEvent(
    new StorageEvent('storage', { key: 'other', newValue: 'declined' }),
  );
  window.dispatchEvent(
    new StorageEvent('storage', { key: 'personalization', newValue: null }),
  );
  expect(readDecision()).toBe('accepted');

  localStorage.setItem('personalization', 'declined');
  notify.mockClear();
  window.dispatchEvent(
    new StorageEvent('storage', {
      key: 'personalization',
      newValue: 'declined',
    }),
  );
  expect(notify).toHaveBeenCalledOnce();
  expect(readDecision()).toBe('declined');
  expect(hasTemporaryDecision()).toBe(false);
  unsubscribe();
});

it('keeps a refusal when an older approval from another tab arrives late', async () => {
  const { readDecision, saveDecision, subscribeToDecision } =
    await import('./personalization');
  const unsubscribe = subscribeToDecision(() => {});
  localStorage.setItem('personalization', 'accepted');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  saveDecision('declined');
  window.dispatchEvent(
    new StorageEvent('storage', {
      key: 'personalization',
      newValue: 'accepted',
    }),
  );
  expect(readDecision()).toBe('declined');
  unsubscribe();
});
