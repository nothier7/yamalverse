import type { ProgressionFilters, ProgressionPoint, ProgressionView } from './progression.ts';

export function progressionQuery({ view, metric, period, competitions }: ProgressionFilters, matchId: number) {
  const params = new URLSearchParams({ view, metric });
  if (period.kind === 'all') params.set('period', 'all');
  else params.set(period.kind, String(period.value));
  for (const competition of competitions) params.append('comp', competition);
  params.set('match', String(matchId));
  return params;
}

export function progressionLayout(points: ProgressionPoint[], view: ProgressionView, width: number, height: number) {
  const form = view === 'form';
  const values = points.map(point => form ? point.value : point.total);
  const maximum = values.reduce<number>((max, value) => Math.max(max, value ?? 0), 0);
  const desired = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(desired));
  const factor = [1, 2, 2.5, 5, 10].find(n => n * magnitude >= desired) ?? 10;
  const step = Math.ceil(factor * magnitude);
  const limit = Math.max(step, Math.ceil(maximum / step) * step);
  const ticks = Array.from({ length: limit / step + 1 }, (_, i) => i * step);
  const left = Math.max(28, String(limit).length * 9 + 12);
  const right = width - 14;
  const top = 40;
  const bottom = height - 52;
  const spacing = (right - left) / Math.max(points.length, 1);
  const x = (i: number) => +(left + (i + 0.5) * spacing).toFixed(2);
  const y = (n: number) => +(bottom - n / limit * (bottom - top)).toFixed(2);

  const count = Math.min(points.length, Math.max(2, Math.floor((right - left) / 106)));
  const labels = Array.from({ length: count }, (_, i) =>
    Math.round(i * (points.length - 1) / Math.max(count - 1, 1)));

  const segments: { start: number; end: number; d: string; first: number }[] = [];
  points.forEach(({ average, total }, i) => {
    const n = form ? average : total;
    if (n === null) return;
    const prev = segments.at(-1);
    if (prev && prev.end + 1 === i) {
      prev.end = i;
      prev.d += 'L' + x(i) + ' ' + y(n);
    } else {
      segments.push({ start: i, end: i, first: n, d: 'M' + x(i) + ' ' + y(n) });
    }
  });
  return { left, right, top, bottom, spacing, x, y, labels, ticks, values, segments };
}
