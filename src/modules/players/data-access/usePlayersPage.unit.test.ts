// @vitest-environment jsdom
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { playerOverviewSearchDefaults } from '@/modules/players/domain/types/playerOverviewSearch';
import { fetchPlayersPage } from './api/fetchPlayersPage';
import { usePlayersPage } from './usePlayersPage';

// Never answers, so a page's request stays pending until it is aborted.
vi.mock('./api/fetchPlayersPage', () => ({
  fetchPlayersPage: vi.fn(() => new Promise(() => {})),
}));

describe('usePlayersPage', () => {
  it('aborts the request of a page the visitor has left', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);
    const { rerender } = renderHook(
      ({ page }) =>
        usePlayersPage({ ...playerOverviewSearchDefaults, page }, 'en'),
      { wrapper, initialProps: { page: 1 } },
    );
    await waitFor(() => expect(fetchPlayersPage).toHaveBeenCalledTimes(1));
    const firstSignal = vi.mocked(fetchPlayersPage).mock.calls[0]?.[2]?.signal;
    expect(firstSignal?.aborted).toBe(false);

    rerender({ page: 2 });
    await waitFor(() => expect(fetchPlayersPage).toHaveBeenCalledTimes(2));

    expect(firstSignal?.aborted).toBe(true);
  });
});
