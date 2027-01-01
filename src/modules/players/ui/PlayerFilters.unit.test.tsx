import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PlayerFilters as PlayerFilterValues } from '@/modules/players/domain/types/playerOverviewSearch';
import frenchFlag from '@/assets/flags/fr.svg';
import i18n from '@/lib/i18n';
import type { FilterLinkProps } from '@/shared/ui/list-filters/ListFilters';
import { mockMatchMedia } from '@/shared/ui/matchMediaMocks';
import { PlayerFilters } from './PlayerFilters';

const onApply = vi.fn();

// Stands in for the router link the player overview passes.
function FilterLink({
  change: _change,
  children,
  ...props
}: FilterLinkProps<PlayerFilterValues>) {
  return (
    <a href="/players" {...props}>
      {children}
    </a>
  );
}

function renderFilters(values: PlayerFilterValues) {
  render(
    <PlayerFilters
      nationalities={['CZ', 'FR']}
      locale="en"
      values={values}
      onApply={onApply}
      FilterLink={FilterLink}
      onUseFilterLink={() => {}}
      announcement=""
    />,
  );
}

let viewport: ReturnType<typeof mockMatchMedia>;

beforeEach(async () => {
  viewport = mockMatchMedia(true);
  onApply.mockReset();
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
  viewport.restore();
});

describe('PlayerFilters nationality', () => {
  it('offers France with the French flag and applies it', async () => {
    renderFilters({ nationality: 'all', sex: 'all' });

    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(screen.getByRole('combobox', { name: 'Nationality' }));
    const france = screen.getByRole('option', { name: 'France' });
    expect(france.querySelector('img')?.getAttribute('src')).toBe(frenchFlag);
    // Base UI ignores a click on an option that was never hovered.
    fireEvent.mouseMove(france);
    fireEvent.click(france);
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() =>
      expect(onApply).toHaveBeenCalledWith({ nationality: 'FR', sex: 'all' }),
    );
  });

  it('shows a chip with the French flag and the name of France', () => {
    renderFilters({ nationality: 'FR', sex: 'all' });

    const chip = screen.getByRole('link', { name: 'Remove filter: France' });

    expect(chip.textContent).toBe('France');
    expect(chip.querySelector('img')?.getAttribute('src')).toBe(frenchFlag);
  });
});
