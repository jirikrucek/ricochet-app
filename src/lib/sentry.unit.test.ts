// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const { captureException, init, tracing } = vi.hoisted(() => ({
  captureException: vi.fn(),
  init: vi.fn(),
  tracing: vi.fn(),
}));

vi.mock('@sentry/react', () => ({
  captureException,
  init,
  tanstackRouterBrowserTracingIntegration: tracing,
}));

// initSentry puts listeners on window, which outlives the module a test imports,
// so each test removes the ones it added.
const addedListeners: Parameters<typeof window.removeEventListener>[] = [];

beforeEach(() => {
  const addEventListener = window.addEventListener.bind(window);
  vi.spyOn(window, 'addEventListener').mockImplementation((...args) => {
    addedListeners.push(args as Parameters<typeof window.removeEventListener>);
    addEventListener(...args);
  });
});

afterEach(() => {
  for (const args of addedListeners.splice(0)) {
    window.removeEventListener(...args);
  }
  vi.restoreAllMocks();
  vi.resetModules();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

it('receives a blank DSN by default and leaves the SDK uninitialized', async () => {
  const { sentryEnabled, initSentry } = await import('./sentry');

  expect(import.meta.env.VITE_SENTRY_DSN).toBe('');
  expect(sentryEnabled).toBe(false);
  initSentry({} as Parameters<typeof initSentry>[0]);
  expect(init).not.toHaveBeenCalled();
});

it('can enable Sentry with an isolated DSN stub', async () => {
  const dsn = 'https://public@example.test/1';
  vi.stubEnv('VITE_SENTRY_DSN', dsn);
  const { sentryEnabled, initSentry } = await import('./sentry');
  const router = {} as Parameters<typeof initSentry>[0];

  expect(sentryEnabled).toBe(true);
  initSentry(router);
  expect(tracing).toHaveBeenCalledWith(router);
  expect(init).toHaveBeenCalledWith(expect.objectContaining({ dsn }));
});

it.each(['preview', 'production'])(
  'tags events with the %s Vercel environment',
  async (vercelEnv) => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.test/1');
    vi.stubEnv('VITE_VERCEL_ENV', vercelEnv);
    const { initSentry } = await import('./sentry');

    initSentry({} as Parameters<typeof initSentry>[0]);

    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({ environment: vercelEnv }),
    );
  },
);

it('tags events with the Vite mode outside Vercel', async () => {
  vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.test/1');
  vi.stubEnv('VITE_VERCEL_ENV', '');
  vi.stubEnv('MODE', 'development');
  const { initSentry } = await import('./sentry');

  initSentry({} as Parameters<typeof initSentry>[0]);

  expect(init).toHaveBeenCalledWith(
    expect.objectContaining({ environment: 'development' }),
  );
});

it('sends the deployed commit as the release', async () => {
  vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.test/1');
  vi.stubEnv('VITE_SENTRY_RELEASE', '0123abc');
  const { initSentry } = await import('./sentry');

  initSentry({} as Parameters<typeof initSentry>[0]);

  expect(init).toHaveBeenCalledWith(
    expect.objectContaining({ release: '0123abc' }),
  );
});

it('sends no release outside a Vercel build', async () => {
  vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.test/1');
  vi.stubEnv('VITE_SENTRY_RELEASE', '');
  const { initSentry } = await import('./sentry');

  initSentry({} as Parameters<typeof initSentry>[0]);

  expect(init).toHaveBeenCalledWith(
    expect.objectContaining({ release: undefined }),
  );
});

it('reports a route chunk that fails to load as a warning tagged as a chunk-load failure', async () => {
  vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.test/1');
  const { initSentry } = await import('./sentry');
  initSentry({} as Parameters<typeof initSentry>[0]);
  const payload = new TypeError('Failed to fetch dynamically imported module');
  const event = new Event('vite:preloadError', { cancelable: true });
  Object.assign(event, { payload });

  window.dispatchEvent(event);

  expect(captureException).toHaveBeenCalledTimes(1);
  expect(captureException).toHaveBeenCalledWith(payload, {
    level: 'warning',
    tags: { failure: 'chunk-load' },
  });
  // Not cancelled, so Vite rethrows and the router can reload the page.
  expect(event.defaultPrevented).toBe(false);
});

it('reports no chunk-load failure when Sentry has no DSN', async () => {
  const { initSentry } = await import('./sentry');
  initSentry({} as Parameters<typeof initSentry>[0]);

  window.dispatchEvent(new Event('vite:preloadError'));

  expect(captureException).not.toHaveBeenCalled();
});
