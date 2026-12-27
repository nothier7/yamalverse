import reports from '../../../scripts/backfills/fifa-distribution-defense.json' with { type: 'json' };
import runs from '../../../scripts/backfills/fifa-movement.json' with { type: 'json' };
import movements from '../../../scripts/backfills/fifa-progression.json' with { type: 'json' };
import distributions from '../../../scripts/backfills/fifa-progressions-detail.json' with { type: 'json' };
import type { Locale } from './locale.ts';
import type { CupGame, WorldCupRun } from './worldCup.ts';

export const measures = [
  { key: 'rating', en: 'Rating', es: 'Valoración' },
  { key: 'speed', en: 'Top speed (km/h)', es: 'Velocidad punta (km/h)' },
  { key: 'distance', en: 'Distance (km)', es: 'Distancia (km)' },
  { key: 'sprints', en: 'Sprints', es: 'Esprints' },
  { key: 'runs', en: 'High-speed runs', es: 'Carreras a alta velocidad' },
  { key: 'offers', en: 'Offers to receive', es: 'Ofrecimientos' },
  { key: 'received', en: 'Offers rewarded', es: 'Ofrecimientos con recepción' },
  { key: 'passes', en: 'Passes completed', es: 'Pases completados' },
  { key: 'crosses', en: 'Crosses completed', es: 'Centros completados' },
  { key: 'breaks', en: 'Line breaks completed', es: 'Rupturas de línea completadas' },
  { key: 'progressions', en: 'Ball progressions', es: 'Progresiones con balón' },
  { key: 'take-ons', en: 'Take-ons attempted', es: 'Regates intentados' },
  { key: 'step-ins', en: 'Step-ins', es: 'Conducciones de avance' },
  { key: 'pressures', en: 'Direct pressures', es: 'Presiones directas' },
  { key: 'indirect', en: 'Indirect pressures', es: 'Presiones indirectas' },
  { key: 'regains', en: 'Possession regains', es: 'Recuperaciones' },
  { key: 'tackles', en: 'Tackles won', es: 'Entradas ganadas' },
  { key: 'blocks', en: 'Blocks', es: 'Bloqueos' },
] as const;
export type CupMetric = typeof measures[number]['key'];

function data(game: CupGame) {
  if (!game.moment) return null;
  const { id, fifa } = game.moment;
  const row = reports.reports.find(r => r.id === id);
  const motion = movements.find(r => r.id === id && r.document === fifa.document);
  const progress = distributions.reports.find(r => r.id === id);
  const run = runs.find(r => r.id === id && r.document === fifa.document);
  if (!row || !motion || !progress || !run || row.source !== motion.source || progress.source !== row.source) return null;
  const { distribution: p, defending: d } = row;
  const stat = (value: number, page: number, attempts?: number) =>
    ({ value, url: row.source + '#page=' + page, attempts });
  return {
    speed: stat(fifa.topSpeed, fifa.speedPage), distance: stat(fifa.metres / 1000, fifa.speedPage),
    sprints: stat(fifa.sprints, fifa.speedPage), runs: stat(run.high_speed_runs, run.page),
    offers: stat(motion.offers.total, motion.offers.page),
    received: stat(motion.offers.received, motion.offers.page, motion.offers.total),
    passes: stat(p.completed, p.page, p.attempted), crosses: stat(p.crossesCompleted, p.page, p.crosses),
    breaks: stat(motion.line_breaks.completed, motion.line_breaks.page, motion.line_breaks.attempted),
    progressions: stat(progress.ball_progressions, progress.page),
    'take-ons': stat(progress.take_ons, progress.page), 'step-ins': stat(progress.step_ins, progress.page),
    pressures: stat(d.direct, d.page), indirect: stat(d.indirect, d.page), regains: stat(d.regains, d.page),
    tackles: stat(d.tacklesWon, d.page, d.tackles), blocks: stat(d.blocks, d.page),
  };
}

export function cupValue(value: number | null, key: CupMetric, locale: Locale) {
  if (value === null) return '–';
  const decimals = key === 'distance' ? 2 : key === 'speed' || key === 'rating' ? 1 : 0;
  return value.toFixed(decimals).replace('.', locale === 'es' ? ',' : '.');
}

type Params = Pick<URLSearchParams, 'get'>;
export function cupComparison(run: WorldCupRun, params?: Params) {
  const rows = run.games.map(data);
  const available = rows.every(row => row !== null) ? measures : [measures[0]];
  const metric = available.find(m => m.key === params?.get('metric')) ?? measures[0];
  const { key } = metric;
  const active = run.games.findIndex(g => String(g.match.id) === params?.get('fixture'));
  const selected = active < 0 ? run.games.length - 1 : active;
  const compare = run.games.findIndex((g, i) => i !== selected && String(g.match.id) === params?.get('compare'));
  const values = run.games.map((game, i) => key === 'rating' ? game.rating : rows[i]?.[key].value ?? null);
  const known = values.filter(n => n !== null);
  const peak = known.length ? Math.max(...known) : null;
  const summary = !known.length ? null : key === 'speed' ? peak :
    known.reduce((a,b) => a + b, 0) / (key === 'rating' ? known.length : 1);
  return { rows, available, metric, selected, compare, values, peak, summary, count: known.length };
}

export type CupComparison = ReturnType<typeof cupComparison>;

export function cupSelection(run: WorldCupRun, metric: CupMetric, selected: number, compare: number) {
  const params = new URLSearchParams({ fixture: String(run.games[selected].match.id), metric });
  if (compare !== selected && run.games[compare]) params.set('compare', String(run.games[compare].match.id));
  return params;
}

export function cupImageSelection(run: WorldCupRun, q: URLSearchParams) {
  const view = cupComparison(run, q);
  const wanted = cupSelection(run, view.metric.key, view.selected, view.compare);
  for (const key of ['fixture', 'metric', 'compare']) if (wanted.get(key) !== q.get(key)) return null;
  return view;
}

export function cupImageRun(runs: WorldCupRun[], params: URLSearchParams) {
  const year = params.get('year');
  if (year) return runs.find(run => run.year === year);
  const fixture = params.get('fixture');
  return fixture ? runs.find(run => run.games.some(g => String(g.match.id) === fixture)) : runs[0];
}

export function cupPreviewUrls(runs: WorldCupRun[], locale: Locale, canonical: string,
  query: Record<string, string | string[] | undefined>) {
  const image = '/world-cup/chart?locale=' + locale;
  const fallback = { shared: canonical, image };
  const params = new URLSearchParams();
  for (const key of ['fixture', 'compare', 'metric']) {
    const value = query[key];
    if (value === undefined) continue;
    if (typeof value !== 'string') return fallback;
    params.set(key, value);
  }
  if (!params.has('fixture') || !params.has('metric')) return fallback;
  const run = cupImageRun(runs, params);
  if (!run || !cupImageSelection(run, params)) return fallback;
  return { shared: canonical + '?' + params, image: image + '&' + params };
}
