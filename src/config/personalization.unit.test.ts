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
