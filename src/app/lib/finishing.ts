import possession from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
import { fotmobExpected } from './expectedStats.ts';
import type { ShootingRow } from './queries/getMatchLog';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

type Match = Pick<ShootingRow, 'id' | 'team' | 'date' | 'competition' | 'opponent' | 'result_score' | 'goals' | 'expected_source_url' | 'fotmob_xg'>;
export const teams = ['all', 'club', 'international'] as const;
export const windows = [1, 5, 10] as const;
type Team = typeof teams[number];
type Filters = { team: Team; season: string; window: typeof windows[number] };
const reports = new Map(possession.map(r => [r.id, r]));

function period(date: string, team: Team) {
  if (team === 'international') return date.slice(0, 4);
  const start = Number(date.slice(0, 4)) - Number(date.slice(5, 7) < '08');
  return start + '-' + String(start + 1).slice(-2);
}

function pair(row: Match) {
  const report = reports.get(row.id);
  const expected = fotmobExpected(row);
  if (!report || expected?.xg == null || report.url !== expected.url || report.date !== row.date ||
      report.team !== row.team || report.opponent !== row.opponent || report.competition !== row.competition ||
      report.score !== row.result_score?.replace('–', '-') || row.goals === null ||
      !Number.isInteger(row.goals) || row.goals < 0) return null;
  const xgot = report.expected_goals_on_target_variant;
  if (xgot === null || !Number.isFinite(xgot) || xgot < 0 || report.ShotsOnTarget === null || xgot > report.ShotsOnTarget) return null;
  return { id: row.id, date: row.date, opponent: report.opponent, goals: row.goals, xg: expected.xg, xgot, url: report.url };
}

type Game = NonNullable<ReturnType<typeof pair>>;
function totals(games: Game[]) {
  let goals = 0, before = 0, after = 0;
  for (const game of games) {
    goals += game.goals;
    before += Math.round(game.xg * 100);
    after += Math.round(game.xgot * 100);
  }
  return { goals, xg: before / 100, xgot: after / 100, delta: (after - before) / 100 };
}

export function finishingReport(rows: readonly Match[], params: URLSearchParams) {
  const team = teams.find(t => t === params.get('team')) ?? 'all';
  const scope = rows.filter(row => team === 'all' || row.team === (team === 'club' ? 'Barcelona' : 'Spain'))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const entries = scope.map(row => ({ season: period(row.date, team), game: pair(row) }));
  const periods = [...new Set(entries.map(entry => entry.season))].reverse();
  const season = periods.find(p => p === params.get('season')) ?? 'all';
  const window = windows.find(n => String(n) === params.get('window')) ?? 10;
  const filters = { team, season, window };

  function sample(key: string) {
    const selected = key === 'all' ? entries : entries.filter(entry => entry.season === key);
    const games = selected.flatMap(entry => entry.game ? [entry.game] : []);
    return { games, count: selected.length, summary: games.length ? totals(games) : null };
  }

  const selected = sample(season);
  const history = periods.map(key => {
    const { games, count, summary } = sample(key);
    return { season: key, covered: games.length, count, summary };
  });
  // Do not pad the beginning with smaller windows or treat unreported matches as zero.
  const span = selected.games.length < window ? 1 : window;
  const trend = selected.games.slice(span - 1).map((last, i) => {
    const games = selected.games.slice(i, i + span);
    return { id: last.id, start: games[0].date, end: last.date, opponent: last.opponent, ...totals(games) };
  });
  return { ...selected, history, filters, span, trend };
}

export type FinishReport = ReturnType<typeof finishingReport>;

export function finishQuery(filters: Filters) {
  const query = new URLSearchParams();
  if (filters.team !== 'all') query.set('team', filters.team);
  if (filters.season !== 'all') query.set('season', filters.season);
  if (filters.window !== 10) query.set('window', String(filters.window));
  return query;
}

export function finishHref(locale: SiteLanguage, filters: Filters) {
  const query = finishQuery(filters);
  return (localizedPath('/finishing', locale) ?? '/finishing') + (query.size ? '?' + query : '');
}

export function finishImage(locale: SiteLanguage, filters: Filters, square = false) {
  const query = finishQuery(filters);
  query.set('locale', locale);
  if (square) query.set('format', 'square');
  return '/finishing/chart?' + query;
}
