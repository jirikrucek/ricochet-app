import { describe, expect, it } from 'vitest';

import { toTournamentDetail } from './toTournamentDetail';
import type { TournamentDetailRow } from './tournamentDetailRow';
import { buildTournamentDetailRow } from './tournamentDetailRowMocks';

describe('toTournamentDetail', () => {
  it('maps every field of a row', () => {
    const row = buildTournamentDetailRow({
      id: 7,
      name: 'Amber Open',
      host_country: 'PL',
      start_date: '2026-09-12',
      end_date: '2026-09-13',
      venue_name: 'Amber Sports Hall',
      venue_map_url: 'https://maps.example.com/amber-sports-hall',
    });

    expect(toTournamentDetail(row)).toEqual({
      id: 7,
      name: 'Amber Open',
      hostCountry: 'PL',
      startDate: '2026-09-12',
      endDate: '2026-09-13',
      venueName: 'Amber Sports Hall',
      venueMapUrl: 'https://maps.example.com/amber-sports-hall',
    });
  });

  it.each<[string, Partial<TournamentDetailRow>]>([
    ['an empty venue', { venue_name: '' }],
    ['a map link that runs script', { venue_map_url: 'javascript:alert(1)' }],
    ['a map link without https', { venue_map_url: 'http://maps.example.com/' }],
    ['an empty name', { name: '' }],
  ])('rejects %s', (_, overrides) => {
    expect(() =>
      toTournamentDetail(buildTournamentDetailRow(overrides)),
    ).toThrow();
  });
});
