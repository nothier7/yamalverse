import { comparisonPlot, type Observation } from '../../lib/expectedReport.ts';

export const colors = {
  ink: '#0b1428', line: '#34435b', text: '#bdcde5', actual: '#60e6ce', estimate: '#ffd486',
};

export function plot(points: readonly Observation[], width: number, height: number) {
  const chart = comparisonPlot(points, width, height);
  const reverse = points.map((p, i) => 'L' + chart.x(i) + ' ' + chart.y(p.sum)).reverse();
  const gap = chart.count + reverse.join('') + 'Z';
  const steps = Math.min(4, points.length);
  const matches = Array.from({ length: steps + 1 }, (_, i) =>
    Math.round(points.length * i / Math.max(steps, 1)));

  // Keep labels apart even on a tie, without moving the data marks.
  const end = points.at(-1);
  const actual = chart.y(end?.count ?? 0);
  const estimate = chart.y(end?.sum ?? 0);
  const padding = height * 0.08;
  const center = Math.max(padding, Math.min(height - padding, (actual + estimate) / 2));
  const offsets = Math.abs(actual - estimate) >= 2 * padding
    ? { actual, estimate }
    : actual <= estimate
      ? { actual: center - padding, estimate: center + padding }
      : { actual: center + padding, estimate: center - padding };

  return { ...chart, gap, matches, offsets };
}
