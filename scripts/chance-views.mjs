import { foulViews } from './foul-map-variants.mjs';

// Both reports have a view=map. Match the page as well as the filter.
export const chartViews = [
  ...foulViews.map(view => ({ ...view, page: 'fouls-drawn', marker: 'id="foul-map"', square: false })),
  ...['map', 'finishing', 'quality', 'big', 'keepers', 'scatter', 'assists', 'network', 'zones', 'expected'].map(view => ({
    page: 'chance-creation', query: 'view=' + view, stem: '/view-' + view,
    marker: 'data-yv-chance-view="' + view + '"', square: true,
    chart: locale => '/chance-creation/chart?locale=' + locale + '&view=' + view,
  })),
];
