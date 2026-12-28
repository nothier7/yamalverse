import { foulCardFilters, foulZones } from '../src/app/lib/foulMapSelection.ts';

// Snapshot the common links, not a product of every season, team and zone.
// The chart and the HTML must always come from the same filtered report.
export const foulViews = [
  '', '&competition=all', '&team=international',
  ...foulCardFilters.filter(card => card !== 'all').map(card => '&card=' + card),
  ...foulZones.filter(zone => zone !== 'all').map(zone => '&zone=' + zone),
].map((suffix, index) => ({
  query: 'view=map' + suffix,
  stem: '/map-' + index,
  chart: locale => '/fouls-drawn/map/chart?locale=' + locale + suffix,
}));
