import { shareUrl } from './engagement.ts';
import { foulCardFilters, foulZones, type FoulCardFilter, type FoulZone } from './foulMapSelection.ts';
import { defaultMinimum, pressureParams, pressurePath, type PressureFilters } from './pressure.ts';
import type { SiteLanguage } from './siteLanguages';

export type FoulSelection = { filters: PressureFilters; zone: FoulZone; card: FoulCardFilter };

export function readFoulSelection(params: URLSearchParams, filters: PressureFilters): FoulSelection {
  return {
    filters,
    zone: foulZones.find(key => key === params.get('zone')) ?? 'all',
    card: foulCardFilters.find(key => key === params.get('card')) ?? 'all',
  };
}

function selectionParams({ filters, zone, card }: FoulSelection, query: URLSearchParams) {
  // Opponent and minimum minutes apply to the scatter plot, not to the pitch.
  const params = pressureParams({ ...filters, min: defaultMinimum(filters), opponent: null });
  params.forEach((value, key) => query.set(key, value));
  if (zone !== 'all') query.set('zone', zone);
  if (card !== 'all') query.set('card', card);
  return query;
}

export function foulMapHref(locale: SiteLanguage, selection: FoulSelection, share = false) {
  const params = selectionParams(selection, new URLSearchParams({ view: 'map' }));
  const path = pressurePath(locale);
  return share ? shareUrl(path, params) + '#foul-map' : path + '?' + params;
}

export function foulMapChart(locale: SiteLanguage, selection: FoulSelection) {
  return '/fouls-drawn/map/chart?' + selectionParams(selection, new URLSearchParams({ locale }));
}

export function matchesFoulChart(query: URLSearchParams, locale: SiteLanguage, selection: FoulSelection) {
  const expected = selectionParams(selection, new URLSearchParams({ locale }));
  return query.size === expected.size && [...expected].every(([key, value]) => query.get(key) === value);
}
