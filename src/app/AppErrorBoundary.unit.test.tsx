import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/lib/i18n';
import { Sentry } from '@/lib/sentry';
import { AppErrorBoundary } from './AppErrorBoundary';

function Broken(): never {
  throw new Error('render failed');
}

describe('AppErrorBoundary', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    // React logs a caught render error to the console; the test expects one.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(async () => {
    cleanup();
    vi.restoreAllMocks();
    await Sentry.close();
  });

  it('renders the reload button with the Button component', () => {
    render(
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>,
    );

    const reload = screen.getByRole('button', { name: 'Reload page' });
    expect(reload.getAttribute('data-slot')).toBe('button');
  });
});
