import { matchScope, type MatchScope } from './matchArchive.ts';
import { presentMatchStats } from './matchConfidence.ts';
import { getOpponentPeriods } from './opponents.ts';
import { getProgressionOptions } from './progression.ts';
import type { Locale } from './locale';
import type { ShootingRow } from './queries/getMatchLog';

export type Efficiency = 'conversion' | 'accuracy';
type Filters = { scope: MatchScope; period: string | null; competition: string; stat: Efficiency };
export const windowSize = 10;

export function shootingParams({ scope, period, competition, stat }: Filters) {
  const params = new URLSearchParams();
  if (scope !== 'all') params.set('team', scope.toLowerCase());
  if (period) params.set('period', period);
  if (competition) params.set('competition', competition);
  if (stat !== 'conversion') params.set('stat', stat);
  return params;
}

export function shootingHref(locale: Locale, filters: Filters) {
  const base = locale === 'es' ? '/es/remates' : '/shooting';
  const query = shootingParams(filters);
  return query.size ? base + '?' + query : base;
}

export function chartHref(locale: Locale, filters: Filters) {
  const params = new URLSearchParams({ locale });
  shootingParams(filters).forEach((value, key) => params.set(key, value));
  return '/shooting/chart?' + params;
}

function efficiency(rows: readonly ShootingRow[], stat: Efficiency) {
  let games = 0, shots = 0, made = 0;
  for (const row of rows) {
    const n = stat === 'accuracy' ? row.shots_on_target : row.goals;
    if (row.shots_total === null || n === null || n < 0 || n > row.shots_total) continue;
    games++;
    made += n;
    shots += row.shots_total;
  }
  return { games, shots, made, rate: shots > 0 ? 100 * made / shots : null };
}

export function shootingSummary(rows: readonly ShootingRow[]) {
  let nonPenalty = 0, penaltyGames = 0, xg = 0, xgGoals = 0, xgGames = 0;
  for (const row of rows) {
    const { goals, penalty_goals } = row;
    if (goals === null) continue;
    if (penalty_goals !== null && penalty_goals >= 0 && penalty_goals <= goals) {
      nonPenalty += goals - penalty_goals;
      penaltyGames++;
    }
    const expected = presentMatchStats(row).xg;
    if (expected !== null && expected >= 0) {
      xg += expected;
      xgGoals += goals;
      xgGames++;
    }
  }
  return {
    games: rows.length, conversion: efficiency(rows, 'conversion'), accuracy: efficiency(rows, 'accuracy'),
    nonPenalty: penaltyGames ? nonPenalty : null, penaltyGames,
    expected: xgGames ? { games: xgGames, xg, goals: xgGoals, difference: xgGoals - xg } : null,
  };
}

function rolling(rows: readonly ShootingRow[], stat: Efficiency) {
  return rows.slice(windowSize - 1).map((last, i) => {
    const line = efficiency(rows.slice(i, i + windowSize), stat);
    return {
      ...line, rate: line.games === windowSize ? line.rate : null,
      from: rows[i].date, to: last.date, opponent: last.opponent, id: last.id,
    };
  });
}
export type WindowPoint = ReturnType<typeof rolling>[number];

function periodKey(row: ShootingRow) {
  if (row.type === 'Club' && row.season) return 'season:' + row.season;
  if (row.type === 'International' && row.year) return 'year:' + row.year;
  return null;
}

export function shootingReport(rows: readonly ShootingRow[], params: URLSearchParams) {
  const requested = matchScope(params.get('team'));
  const period = rows.find(row => (requested === 'all' || row.type === requested)
    && params.has('period') && periodKey(row) === params.get('period'));
  const scope = period?.type ?? requested;
  const team = scope === 'all' ? rows : rows.filter(row => row.type === scope);
  const selectedPeriod = period ? periodKey(period) : null;
  const pool = selectedPeriod ? team.filter(row => periodKey(row) === selectedPeriod) : team;
  const { competitions } = getProgressionOptions(pool);
  const competition = competitions.find(name => name === params.get('competition')) ?? '';
  const filters: Filters = {
    scope, period: selectedPeriod, competition,
    stat: params.get('stat') === 'accuracy' ? 'accuracy' : 'conversion',
  };
  const matchesCompetition = (row: ShootingRow) => !competition || row.competition === competition;
  const games = pool.filter(matchesCompetition).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const seasonPool = team.filter(matchesCompetition);
  const { seasons, years } = getOpponentPeriods(seasonPool, scope);
  const series = [
    ...seasons.map(label => ({ id: 'season:' + label, label, scope: 'Club' as const })),
    ...years.map(year => ({ id: 'year:' + year, label: String(year), scope: 'International' as const })),
  ].map(segment => ({
    ...segment, summary: shootingSummary(seasonPool.filter(row => periodKey(row) === segment.id)),
  }));
  const best = games.flatMap(row => {
    const { goals, shots_total: shots } = row;
    if (goals === null || !goals || shots === null || shots < goals) return [];
    return [{ row, shots, goals, rate: goals / shots * 100 }];
  }).sort((a, b) => b.rate - a.rate || b.goals - a.goals || b.row.date.localeCompare(a.row.date)
    || b.row.id - a.row.id).slice(0, 5);
  return { filters, competitions, series, best, summary: shootingSummary(games), trend: rolling(games, filters.stat) };
}
export type ShootingReport = ReturnType<typeof shootingReport>;

export function plot(points: readonly WindowPoint[]) {
  const top = Math.max(10, Math.ceil(Math.max(0, ...points.map(p => p.rate ?? 0)) / 10) * 10);
  const coordinates = points.map(({ rate }, i) => ({
    x: points.length === 1 ? 0.5 : i / (points.length - 1),
    y: rate === null ? null : 1 - rate / top,
  }));
  return { top, coordinates };
}

export function linePath({ coordinates }: ReturnType<typeof plot>, width: number, height: number) {
  return coordinates.map(({ x, y }, i) => {
    if (y === null) return '';
    const command = coordinates[i - 1]?.y == null ? 'M' : 'L';
    return command + (x * width).toFixed(2) + ' ' + (y * height).toFixed(2);
  }).join(' ');
}
