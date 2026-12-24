// @vitest-environment jsdom
import { createMemoryHistory } from '@tanstack/react-router';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFilterAnnouncement } from './useFilterAnnouncement';

const initialHref = '/players';
const filteredHref = '/players?sex=female';
const unfilteredResult = 'Showing 1–25 of 100';
const filteredResult = 'Showing 1–25 of 40';

function renderAnnouncement() {
  const history = createMemoryHistory({ initialEntries: [initialHref] });
  const hook = renderHook(
    ({ href, resultText, isShowingPreviousPage }) =>
      useFilterAnnouncement({
        history,
        href,
        resultText,
        isShowingPreviousPage,
      }),
    {
      initialProps: {
        href: initialHref,
        resultText: unfilteredResult,
        isShowingPreviousPage: false,
      },
    },
  );

  const request = (href: string) =>
    act(() => hook.result.current.announceDestination(href));
  const show = (resultText: string, isShowingPreviousPage = false) =>
    hook.rerender({
      href: history.location.href,
      resultText,
      isShowingPreviousPage,
    });

  return { history, hook, request, show };
}

// The timer methods return `vi`, which makes TypeScript type act's result as a
// promise, so the callbacks here return nothing.
const settle = () =>
  act(() => {
    vi.advanceTimersByTime(100);
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useFilterAnnouncement', () => {
  it('does not announce navigation without a filter action', () => {
    const { history, hook, show } = renderAnnouncement();

    act(() => history.push(filteredHref));
    show(filteredResult);
    settle();

    expect(hook.result.current.announcement).toBe('');
  });

  it('only announces after the destination rows are shown', () => {
    const { history, hook, request, show } = renderAnnouncement();

    request(filteredHref);
    show('Showing 1–25 of 101');
    settle();
    expect(hook.result.current.announcement).toBe('');

    act(() => history.push(filteredHref));
    show(unfilteredResult, true);
    settle();
    expect(hook.result.current.announcement).toBe('');

    show(filteredResult);
    settle();
    expect(hook.result.current.announcement).toBe(filteredResult);

    show('Showing 1–25 of 41');
    settle();
    expect(hook.result.current.announcement).toBe(filteredResult);
  });

  it('announces an already cached destination even if its summary is unchanged', () => {
    const { history, hook, request, show } = renderAnnouncement();

    request(filteredHref);
    act(() => history.push(filteredHref));
    show(unfilteredResult);
    settle();

    expect(hook.result.current.announcement).toBe(unfilteredResult);
  });

  it('announces the current result when nothing changed, including a repeated Apply', () => {
    const { hook, request } = renderAnnouncement();

    request(initialHref);
    settle();
    expect(hook.result.current.announcement).toBe(unfilteredResult);

    request(initialHref);
    expect(hook.result.current.announcement).toBe('');
    settle();
    expect(hook.result.current.announcement).toBe(unfilteredResult);

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(hook.result.current.announcement).toBe('');
  });

  it('cancels the request when a navigation goes to a different destination', () => {
    const { history, hook, request, show } = renderAnnouncement();

    request(filteredHref);
    act(() => history.push('/players?page=2'));
    act(() => history.push(filteredHref));
    show(filteredResult);
    settle();

    expect(hook.result.current.announcement).toBe('');
  });

  it('cancels a scheduled announcement when Back leaves the destination', () => {
    const { history, hook, request, show } = renderAnnouncement();

    request(filteredHref);
    act(() => history.push(filteredHref));
    show(filteredResult);
    act(() => history.back());
    show(unfilteredResult);
    settle();

    expect(hook.result.current.announcement).toBe('');
  });
});
