import { afterEach, expect, it, vi } from 'vitest';

const { init, tracing } = vi.hoisted(() => ({
  init: vi.fn(),
  tracing: vi.fn(),
}));

vi.mock('@sentry/react', () => ({
  init,
  tanstackRouterBrowserTracingIntegration: tracing,
}));

afterEach(() => {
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
