import { roundEs, teamEs, type Locale } from './locale.ts';
import type { Tournament, UefaGame, UefaRun } from './uefaRuns.ts';

export const timelineMetrics = ['rating', 'speed', 'distance', 'sprints'] as const;
export type TimelineMetric = typeof timelineMetrics[number];
export function metricName(metric: TimelineMetric, locale: Locale) {
  const es = locale === 'es';
  switch (metric) {
    case 'rating': return es ? 'Valoración' : 'Rating';
    case 'speed': return es ? 'Velocidad punta' : 'Top speed';
    case 'distance': return es ? 'Distancia' : 'Distance';
    case 'sprints': return es ? 'Esprints' : 'Sprints';
  }
}

export function metricText(value: number | null, metric: TimelineMetric, locale: Locale, units = false) {
  if (value === null) return '–';
  const label = value.toFixed(metric === 'distance' ? 2 : metric === 'sprints' ? 0 : 1).replace('.', locale === 'es' ? ',' : '.');
  return !units ? label : label + (metric === 'speed' ? ' km/h' : metric === 'distance' ? ' km' : '');
}

export function tournamentName(run: UefaRun, locale: Locale) {
  return (run.tournament === 'champions-league' ? 'Champions League' : locale === 'es' ? 'Eurocopa' : 'EURO') + ' ' + run.label;
}

export function gameLabels(game: UefaGame, locale: Locale) {
  const { match, stage } = game;
  const es = locale === 'es';
  return {
    team: es ? teamEs(match.team) : match.team,
    opponent: es ? teamEs(match.opponent) : match.opponent ?? '–',
    stage: es ? roundEs(stage) : stage,
    score: match.result_score?.replace('-', '–') ?? '–',
  };
}

export function timelineSelection(runs: UefaRun[], query: Pick<URLSearchParams, 'get'>) {
  const fixture = query.get('fixture');
  const run = runs.find(r => r.games.some(g => String(g.match.id) === fixture)) ??
    runs.find(r => r.label === query.get('group') && query.get('split') === (r.tournament === 'euros' ? 'Year' : 'Season')) ??
    runs[0];
  if (!run) return null;
  const found = run.games.findIndex(g => String(g.match.id) === fixture);
  const index = found < 0 ? run.games.length - 1 : found;
  const game = run.games[index];
  const metric = timelineMetrics.find(k => k === query.get('metric')) ?? 'rating';
  const values = run.games.map(g => metric === 'rating' ? g.rating : g.report?.[metric] ?? null);
  const valid = values.filter(v => v !== null);
  const peak = valid.length ? Math.max(...valid) : null;
  const low = Math.min(metric === 'rating' ? 6 : metric === 'speed' ? 28 : 0, ...valid);
  const high = Math.max(metric === 'rating' ? 9 : metric === 'speed' ? 33 : 1, ...valid);
  const heights = values.map(v => v === null ? null : (v - low) / (high - low));
  return { run, game, index, metric, values, peak, heights };
}

export type Timeline = NonNullable<ReturnType<typeof timelineSelection>>;

export function chartUrl(tournament: Tournament, locale: Locale, params: URLSearchParams, square = false) {
  const query = new URLSearchParams({ competition: tournament, locale });
  for (const key of ['fixture', 'metric']) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  if (square) query.set('format', 'square');
  return '/competitions/chart?' + query;
}

export function readChartQuery(query: URLSearchParams) {
  const locale = query.get('locale');
  const tournament = query.get('competition');
  const format = query.get('format');
  const fixture = query.get('fixture');
  const metric = query.get('metric');
  if ((locale !== 'en' && locale !== 'es') || (tournament !== 'euros' && tournament !== 'champions-league') ||
      (format !== null && format !== 'square') || (fixture !== null && !/^[1-9]\d{0,8}$/.test(fixture)) ||
      (metric !== null && !timelineMetrics.some(k => k === metric)) ||
      query.size !== 2 + Number(format !== null) + Number(fixture !== null) + Number(metric !== null)) return null;
  return { locale, tournament, square: format === 'square', fixture } satisfies {
    locale: Locale; tournament: Tournament; square: boolean; fixture: string | null;
  };
}
