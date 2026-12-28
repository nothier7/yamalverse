import { foulViews } from './foul-map-variants.mjs';
import { parts, shotImage, shotParams, shotPath } from '../src/app/lib/shotMap.ts';

// Only the all-time pitch presets. Fixtures, periods, sources and teams
// remain live rather than multiplying the archive by every combination.
const shotViews = ['all', ...parts].flatMap(part => (part === 'all' ? [true] : [false, true]).map(goalsOnly => {
  const filters = { scope: 'all', period: null, competition: '', fixture: null, view: 'pitch', provider: 'all', part, goalsOnly };
  const query = shotParams(filters).toString();
  return {
    page: shotPath.slice(1), query, stem: '/pitch-' + part + (goalsOnly ? '-goals' : ''), square: true,
    marker: 'href="' + shotPath + '/chart?' + query.replaceAll('&', '&amp;') + '&amp;locale=',
    chart: locale => shotImage(locale, filters),
  };
}));

// Two reports have a view=map. Match the page as well as the filter.
export const chartViews = [
  ...shotViews,
  ...foulViews.map(view => ({ ...view, page: 'fouls-drawn', marker: 'id="foul-map"', square: false })),
  ...['map', 'finishing', 'quality', 'big', 'keepers', 'scatter', 'assists', 'network', 'zones', 'expected'].map(view => ({
    page: 'chance-creation', query: 'view=' + view, stem: '/view-' + view,
    marker: 'data-yv-chance-view="' + view + '"', square: true,
    chart: locale => '/chance-creation/chart?locale=' + locale + '&view=' + view,
  })),
];
