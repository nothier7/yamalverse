import { birthday, readSelection, selectionQuery, type Metric, type Race, type Score } from './careerRace.ts';
import { isSiteLanguage } from './siteLanguages.ts';

export function parsePreviewParams(params: URLSearchParams) {
  const locale = params.get('locale');
  const rival = params.get('rival');
  if (!isSiteLanguage(locale) || (rival !== 'messi' && rival !== 'ronaldo' && rival !== 'both')) return null;

  // Pages normalize noisy shared links. Only render known parameters on the image endpoint.
  const selection = readSelection(params);
  const normalized = selectionQuery(selection);
  normalized.set('locale', locale);
  normalized.set('rival', rival);
  for (const [key, value] of params) {
    if (normalized.get(key) !== value || params.getAll(key).length !== 1) return null;
  }
  return { locale, rival, selection } as const;
}

export const plot = { left: 48, right: 668, top: 24, bottom: 338 };

export function previewPlot(race: Race, score: Score, stat: Metric) {
  const { left, right, top, bottom } = plot;
  const { min, mode } = race;
  const max = score.at;
  const high = Math.max(0, ...score.entries.flatMap(({ points }) =>
    points.filter(row => row.at <= max).map(row => row[stat] ?? 0)));
  const step = [1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100].find(s => 4 * s >= high) ?? Math.ceil(high / 4);
  const x = (at: number) => max === min ? right : Math.round(left + (right - left) * (at - min) / (max - min));
  const y = (n: number) => Math.round(bottom - (bottom - top) * n / (step * 4));
  const levels = [0, 1, 2, 3, 4].map(i => ({ y: y(i * step), value: i * step }));
  const ticks = [];
  if (mode === 'age') {
    for (let year = 15; birthday(year) <= max; year++) ticks.push({ x: x(birthday(year)), value: year });
  } else {
    const interval = [1, 2, 5, 10, 20, 25, 40, 50, 75, 100].find(n => n * 5 >= max) ?? Math.ceil(max / 5);
    ticks.push({ x: x(1), value: 1 });
    for (let n = Math.max(2, interval); n <= max; n += interval) ticks.push({ x: x(n), value: n });
  }
  const paths = score.entries.map(({ player, points, line }, i) => {
    let d = 'M' + x(min) + ' ' + bottom;
    let value = 0;
    for (const point of points) {
      if (point.at > max || point[stat] === null) break;
      const next = point[stat];
      if (next !== value) d += 'H' + x(point.at) + 'V' + y(next);
      value = next;
    }
    const total = line[stat];
    const ties = score.entries.slice(i + 1).filter(item => item.line[stat] === total).length;
    return { player, d: total === null ? d : d + 'H' + right,
      end: total === null ? null : { y: y(total), radius: 8 + 6 * ties } };
  });
  return { ticks, levels, paths };
}
