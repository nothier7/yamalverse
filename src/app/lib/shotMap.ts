import events from '../../../scripts/backfills/fotmob-shot-events.json' with { type: 'json' };
import { competitionKey } from './competitionKey.ts';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export const shotPath = '/shooting/shot-map';
const reports = new Map(events.reports.map(row => [row.id, row]));
type Event = NonNullable<typeof events.reports[number]['shots']>[number];
type Fixture = Pick<MatchLogRow, 'id' | 'opponent' | 'date' | 'result_score' | 'competition' | 'team'>;
export const parts = ['left', 'right', 'head'] as const;
export type ShotPoint = {
  id: number; match: number; date: string; opponent: string; minute: string;
  x: number; y: number; goalY: number; goalZ: number; xg: number; xgot: number | null;
  result: 'goal' | 'saved' | 'miss' | 'blocked' | 'post'; part: typeof parts[number];
};

export function shotSource(game: Fixture) {
  const r = reports.get(game.id);
  return r && r.opponent === game.opponent && r.date === game.date && r.team === game.team &&
    r.score === game.result_score?.replace('–', '-') && game.competition && competitionKey(r.competition) === competitionKey(game.competition) ? r : null;
}

function resultOf(e: Event) {
  if (e.isBlocked) return 'blocked';
  if (e.eventType === 'Goal') return 'goal';
  if (e.isOnTarget) return 'saved';
  if (e.eventType === 'Post') return 'post';
  return 'miss';
}

function toPoint(e: Event, r: typeof events.reports[number]): ShotPoint {
  const part = e.shotType === 'LeftFoot' ? 'left' : e.shotType === 'RightFoot' ? 'right' :
    e.shotType === 'Header' ? 'head' : null;
  if (!part) throw new Error('Unsupported body part in archived shot ' + e.id);
  return {
    id: e.id, match: r.id, date: r.date, opponent: r.opponent,
    minute: String(e.min) + (e.minAdded ? '+' + e.minAdded : '') + '′',
    x: e.x, y: e.y, goalY: e.goalCrossedY, goalZ: e.goalCrossedZ,
    result: resultOf(e), part, xg: e.expectedGoals, xgot: e.expectedGoalsOnTarget,
  };
}

type Filters = ReportFilters & {
  fixture: number | null; part: ShotPoint['part'] | 'all'; view: 'pitch' | 'goal'; goalsOnly: boolean;
};

export function shotParams(f: Filters) {
  const q = reportParams(f);
  if (f.fixture) q.set('fixture', String(f.fixture));
  if (f.view !== 'pitch') q.set('view', f.view);
  if (f.part !== 'all') q.set('part', f.part);
  if (f.goalsOnly) q.set('goals', '1');
  return q;
}
export function shotHref(lang: SiteLanguage, filters: Filters) {
  const query = shotParams(filters);
  return (localizedPath(shotPath, lang) ?? shotPath) + (query.size ? '?' + query : '');
}
export function shotImage(lang: SiteLanguage, filters: Filters, square = false) {
  const q = shotParams(filters);
  q.set('locale', lang);
  if (square) q.set('format', 'square');
  return shotPath + '/chart?' + q;
}

export function onTarget(s: ShotPoint) {
  return s.result === 'goal' || s.result === 'saved';
}

export function shotSummary(shots: readonly ShotPoint[]) {
  const goals = shots.filter(s => s.result === 'goal').length;
  return { attempts: shots.length, goals, target: shots.filter(onTarget).length,
    conversion: shots.length ? goals / shots.length : null };
}

export function shotReport(rows: readonly MatchLogRow[], query: URLSearchParams) {
  const scope = reportScope(rows, query);
  const fixture = scope.games.find(g => String(g.id) === query.get('fixture'));
  const games = fixture ? [fixture] : scope.games;
  const mapped = games.flatMap(g => {
    const record = shotSource(g);
    return record?.shots ? [{ game: g, url: record.url, points: record.shots.map(e => toPoint(e, record)) }] : [];
  });
  const all = mapped.flatMap(g => g.points);
  const filters: Filters = { ...scope.filters, fixture: fixture?.id ?? null,
    view: query.get('view') === 'goal' ? 'goal' : 'pitch',
    part: parts.find(p => p === query.get('part')) ?? 'all',
    goalsOnly: query.get('goals') === '1' };
  const selected = all.filter(s => filters.part === 'all' || s.part === filters.part);
  const visible = selected.filter(s => filters.goalsOnly ? s.result === 'goal' : filters.view === 'pitch' || onTarget(s));
  const distribution = parts.map(part => ({ part, ...shotSummary(all.filter(s => s.part === part)) }));
  return { ...scope, filters, fixture, count: games.length, covered: mapped.length, distribution,
    visible, summary: shotSummary(selected), overall: shotSummary(all), source: fixture ? mapped[0]?.url : undefined };
}

export type ShotReport = ReturnType<typeof shotReport>;

export function chartQuery(q: URLSearchParams) {
  const known = ['team', 'period', 'competition', 'fixture', 'part', 'view', 'goals', 'locale', 'format'];
  if (q.toString().length > 220 || [...q.keys()].some(k => !known.includes(k) || !q.get(k) || q.getAll(k).length !== 1)
    || (q.has('format') && q.get('format') !== 'square')
    || (q.has('team') && !['club', 'international'].includes(q.get('team') ?? ''))
    || (q.has('part') && !parts.some(p => p === q.get('part')))
    || (q.has('view') && q.get('view') !== 'goal') || (q.has('goals') && q.get('goals') !== '1')
    || (q.has('fixture') && !/^[1-9]\d{0,8}$/.test(q.get('fixture') ?? ''))) return null;
  const filters = new URLSearchParams(q);
  filters.delete('locale');
  filters.delete('format');
  return filters;
}
