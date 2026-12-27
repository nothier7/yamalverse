import details from '../../../scripts/backfills/uefa-match-detail.json' with { type: 'json' };
import movement from '../../../scripts/backfills/fifa-movement.json' with { type: 'json' };
import { worldCupMoments } from '../competitions/worldCupMoments.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { uefaReport } from './uefa.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export const competitions = {
  ucl: 'Champions Lg', euro: 'UEFA Euro', nations: 'UEFA Nations League', wcq: 'WCQ',
};
export const metrics = ['speed', 'distance', 'sprints'] as const;
export type SpeedMetric = typeof metrics[number];
type Competition = keyof typeof competitions;
type Source = 'uefa' | 'fifa';
export type SpeedFilters = {
  metric: SpeedMetric;
  period: string | null;
} & ({ source: 'uefa'; competition: Competition | null } | { source: 'fifa'; competition: null });

type Fixture = Pick<MatchLogRow, 'date' | 'id' | 'team' | 'opponent' | 'result_score' | 'competition' | 'minutes' | 'season' | 'goals' | 'assists'>;
const detailIndex = new Map(details.map(row => [row.id, row]));
const cupMatches = new Map(worldCupMoments.map(row => [row.id, row]));

function observation(match: Fixture) {
  const { id, date, team, opponent, competition, minutes, season } = match;
  if (!opponent || !competition || !team) return null;
  const base = { id, date, team, opponent, competition, minutes, season };
  const report = uefaReport(match);
  if (report?.running) {
    const r = report.running;
    const detail = detailIndex.get(id);
    const activity = detail?.url === report.url ? detail.activity : null;
    const bands = activity ? {
      walk: activity.walking_m, jog: activity.jogging_m, low: activity.low_intensity_m,
      high: r.high_intensity_m, sprint: r.sprint_m, standing: activity.standing_m ?? null,
    } : null;
    return { ...base, source: 'uefa', url: report.url, speed: r.top_speed_kmh,
      distance: r.distance_m / 1000, sprints: r.sprints, bands } as const;
  }
  const cup = cupMatches.get(id);
  if (competition !== 'FIFA World Cup' || team !== 'Spain' || !cup || cup.date !== date ||
    cup.opponent !== opponent || cup.score !== match.result_score?.replace('–', '-') ||
    cup.goals !== match.goals || cup.assists !== match.assists) return null;
  const { fifa } = cup;
  const zones = movement.find(r => r.id === id && r.document === fifa.document && r.page === fifa.speedPage);
  return { ...base, source: 'fifa', speed: fifa.topSpeed, distance: fifa.metres / 1000, sprints: fifa.sprints,
    bands: zones ? [zones.zone1_m, zones.zone2_m, zones.zone3_m, zones.zone4_m, zones.zone5_m] : null,
    url: 'https://www.fifatrainingcentre.com/media/native/tournaments/fifa-world-cup/2026/PMSR-'
      + fifa.document + '.pdf#page=' + fifa.speedPage } as const;
}

export type Run = NonNullable<ReturnType<typeof observation>>;

export function speedParams(filters: SpeedFilters) {
  const query = new URLSearchParams();
  if (filters.source === 'fifa') query.set('source', 'fifa');
  if (filters.competition) query.set('competition', filters.competition);
  if (filters.metric !== 'speed') query.set('metric', filters.metric);
  if (filters.period) query.set('period', filters.period);
  return query;
}

export function speedHref(lang: SiteLanguage, filters: SpeedFilters) {
  const path = localizedPath('/speed', lang) ?? '/speed';
  const query = speedParams(filters);
  return path + (query.size ? '?' + query : '');
}

export function speedImage(lang: SiteLanguage, filters: SpeedFilters, square = false) {
  const params = speedParams(filters);
  params.set('locale', lang);
  if (square) params.set('format', 'square');
  return '/speed/chart?' + params;
}

function aggregate(games: Run[]) {
  const peak = games.reduce((best, g) => g.speed > best.speed ? g : best);
  return {
    peak, count: games.length,
    distance: games.reduce((sum, g) => sum + g.distance, 0) / games.length,
    sprints: games.reduce((sum, g) => sum + g.sprints, 0) / games.length,
  };
}

const competitionKeys = (Object.keys(competitions)).filter((key): key is Competition => Object.hasOwn(competitions, key));

export function speedReport(fixtures: readonly Fixture[], query: URLSearchParams) {
  const all = fixtures.map(observation).filter((r): r is Run => r !== null)
    .sort((a,b) => a.date.localeCompare(b.date) || a.id - b.id);
  const source: Source = query.get('source') === 'fifa' ? 'fifa' : 'uefa';
  const pool = all.filter(r => r.source === source);
  const available = competitionKeys.filter(key => pool.some(r => r.competition === competitions[key]));
  const competition = available.find(key => key === query.get('competition')) ?? null;
  const filtered = competition ? pool.filter(r => r.competition === competitions[competition]) : pool;
  const bySeason = competition === 'ucl';
  const periods = new Map<string, Run[]>();
  for (const run of filtered) {
    const period = bySeason && run.season ? run.season.replace('/', '-') : run.date.slice(0, 4);
    const group = periods.get(period) ?? [];
    group.push(run);
    periods.set(period, group);
  }
  const metric = metrics.find(k => query.get('metric') === k) ?? 'speed';
  const requested = query.get('period');
  const period = requested && periods.has(requested) ? requested : null;
  const games = (period && periods.get(period)) || filtered;
  if (!games.length) return null;
  const filters: SpeedFilters = source === 'fifa'
    ? { source, competition: null, metric, period } : { source, competition, metric, period };
  return {
    filters, games, bySeason, available, ...aggregate(games),
    ranked: [...games].sort((a,b) => b[metric] - a[metric] || a.date.localeCompare(b.date)),
    periods: [...periods].reverse().map(([key, group]) => ({ key, ...aggregate(group) })),
  };
}

export type SpeedReport = NonNullable<ReturnType<typeof speedReport>>;
