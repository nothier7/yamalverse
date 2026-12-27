import { chartColors } from '../lib/chartColors';
import type { FinishReport } from '../lib/finishing';

export const colors = { goals: '#a0bce5', xg: chartColors.gold, xgot: '#63eddb' };
export type Trend = FinishReport['trend'];

export function plot(points: Trend, width: number, height: number) {
  const maximum = Math.max(1, ...points.flatMap(p => [p.goals, p.xg, p.xgot]));
  const step = Math.ceil(maximum / 4);
  const top = step * Math.max(2, Math.ceil(maximum / step));
  const spacing = width / Math.max(1, points.length);
  const x = (i: number) => +(spacing * (i + 0.5)).toFixed(2);
  const y = (value: number) => +(height * (1 - value / top)).toFixed(2);
  const line = (key: 'xg' | 'xgot') =>
    points.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p[key])).join('');
  const ticks = Array.from({ length: 1 + top / step }, (_, i) => i * step);
  const bar = Math.min(spacing * 0.82, width / 16);
  const bars = points.map((p, i) => 'M' + (x(i) - bar / 2).toFixed(2) + ' ' + height +
    ' V' + y(p.goals) + ' h' + bar.toFixed(2) + ' V' + height + ' Z').join('');
  return { x, y, ticks, xg: line('xg'), xgot: line('xgot'), bars };
}
