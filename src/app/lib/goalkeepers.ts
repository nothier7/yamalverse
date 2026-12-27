import { postMatch } from './postMatch.ts';
import details from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
import lineups from '../../../scripts/backfills/fotmob-keepers.json' with { type: 'json' };
import extras from '../../../scripts/backfills/365scores-keepers.json' with { type: 'json' };
import { supplementalSource } from './supplementalShots.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { shotSource } from './shotMap.ts';

export const keeperPath = '/shooting/goalkeepers';
const records = new Map([...details.reports, ...postMatch.detail].map(row => [row.id, row]));
const verified = new Map(lineups.reports.map(row => [row.id, row]));
const supplemental = new Map(extras.reports.map(row => [row.id, row]));
type Filters = ReportFilters & { keeper: number | null };
type Duel = {
  id: number | string; match: number; opponent: string; date: string; url: string; minute: string;
  provider: 'FotMob' | '365Scores';
  keeper: number; name: string; source: 'lineup' | 'event';
} & ({ result: 'goal'; point: null } | {
  result: 'goal' | 'saved'; point: { x: number; y: number; goalY: number; goalZ: number };
});

function collect(game: MatchLogRow) {
  const match = shotSource(game), detail = records.get(game.id);
  const duels: Duel[] = [];
  let eligible = 0;
  if (!match || !detail || detail.url !== match.url || detail.date !== match.date ||
      (game.goals !== null && game.goals !== match.goals)) return { duels, eligible, mapped: false };
  const row = verified.get(game.id);
  const lineup = row && row.opponentId === detail.opponentId && row.date === match.date &&
    row.url === match.url && row.minutes === row.duration ? row : null;
  const fixture = { match: match.id, opponent: match.opponent, date: match.date };
  const extra = supplementalSource(match);
  if (extra) {
    const data = supplemental.get(match.id);
    for (const shot of extra.points) {
      const { id, minute, result, x, y, goalY, goalZ } = shot;
      if (result !== 'goal' && result !== 'saved') continue;
      eligible++;
      const link = data?.shots.find(s => '365:' + s.key === id);
      if (!data || !link || data.url !== extra.url || data.fotmob.url !== match.url ||
          link.result.toLowerCase() !== result || goalY === null || goalZ === null) continue;
      if (result === 'goal' && (!lineup || data.fotmob.keeperId !== lineup.keeperId ||
          !link.fotmobGoalId || !lineup.goals.some(event => event === link.fotmobGoalId))) continue;
      duels.push({ ...fixture, id: link.fotmobGoalId ?? id, url: data.url, provider: '365Scores',
        keeper: data.fotmob.keeperId, name: data.keeper.name, source: 'lineup', minute, result,
        point: { x, y, goalY, goalZ } });
    }
    // These maps place goals already in the ledger. Never emit those goal events a second time.
    return { duels, eligible, mapped: true, supplemental: true };
  }
  const info = { ...fixture, url: match.url };
  const names: Record<string, string | undefined> = detail.keepers;
  const events: { id: number; keeperId?: number; isSavedOffLine: boolean }[] = detail.events ?? [];
  for (const shot of match.shots ?? []) {
    if (!shot.isOnTarget || shot.isBlocked || (shot.eventType !== 'Goal' && shot.eventType !== 'AttemptSaved')) continue;
    const event = events.find(e => e.id === shot.id);
    if (!event || event.isSavedOffLine !== false) continue;
    eligible++;
    const keeper = event.keeperId ?? (lineup?.shots.some(id => id === shot.id) ? lineup.keeperId : null);
    const name = event.keeperId ? names[event.keeperId] : lineup?.name;
    if (!keeper || !name) continue;
    duels.push({ ...info, provider: 'FotMob', id: shot.id, keeper, name, source: event.keeperId ? 'event' : 'lineup',
      minute: shot.min + (shot.minAdded ? '+' + shot.minAdded : '') + '′',
      result: shot.eventType === 'Goal' ? 'goal' : 'saved',
      point: { x: shot.x, y: shot.y, goalY: shot.goalCrossedY, goalZ: shot.goalCrossedZ } });
  }
  if (!match.shots) for (const goal of detail.goals) {
    if (goal.shotId !== null) continue;
    eligible++;
    if (lineup?.goals.some(id => id === goal.eventId)) duels.push({ ...info, provider: 'FotMob', id: goal.eventId,
      keeper: lineup.keeperId, name: lineup.name, source: 'lineup', result: 'goal', point: null,
      minute: goal.time + (goal.added ? '+' + goal.added : '') + '′' });
  }
  return { duels, eligible, mapped: match.shots !== null };
}

function summary(duels: Duel[]) {
  const goals = duels.filter(d => d.result === 'goal').length;
  return { goals, saves: duels.length - goals, total: duels.length };
}

export function keeperReport(rows: readonly MatchLogRow[], params: URLSearchParams) {
  const scope = reportScope(rows, params);
  const fixtures = scope.games.map(collect);
  const duels = fixtures.flatMap(f => f.duels);
  const groups = new Map<number, Duel[]>();
  for (const duel of duels) {
    const group = groups.get(duel.keeper);
    if (group) group.push(duel);
    else groups.set(duel.keeper, [duel]);
  }
  const ranking = Array.from(groups, ([id, group]) => ({
    id, name: group[group.length - 1].name, ...summary(group),
  })).sort((a, b) => b.total - a.total || b.goals - a.goals || a.name.localeCompare(b.name, 'en'));
  const selected = ranking.find(r => String(r.id) === params.get('keeper'));
  const filters: Filters = { ...scope.filters, keeper: selected?.id ?? null };
  const visible = selected ? duels.filter(d => d.keeper === selected.id) : duels;
  const sources = fixtures.some(f => f.supplemental) ? 'FotMob + 365Scores' : 'FotMob';
  return { ...scope, filters, ranking, selected, visible, sources, summary: summary(visible),
    eligible: fixtures.reduce((sum, f) => sum + f.eligible, 0), assigned: duels.length,
    mapped: fixtures.filter(f => f.mapped).length, unplaced: visible.filter(d => !d.point).length };
}

export type KeeperReport = ReturnType<typeof keeperReport>;

export function keeperParams(f: Filters) {
  const q = reportParams(f);
  if (f.keeper) q.set('keeper', String(f.keeper));
  return q;
}

export function keeperHref(lang: SiteLanguage, filters: Filters) {
  const q = keeperParams(filters);
  return (localizedPath(keeperPath, lang) ?? keeperPath) + (q.size ? '?' + q : '');
}

export function keeperImage(locale: SiteLanguage, filters: Filters, square = false) {
  const q = keeperParams(filters);
  q.set('locale', locale);
  if (square) q.set('format', 'square');
  return keeperPath + '/chart?' + q;
}

export function keeperQuery(q: URLSearchParams) {
  const known = ['team', 'period', 'competition', 'keeper', 'locale', 'format'];
  if (q.toString().length > 220 || [...q.keys()].some(k => !known.includes(k) || !q.get(k) || q.getAll(k).length !== 1)
    || (q.has('format') && q.get('format') !== 'square')
    || (q.has('team') && !['club', 'international'].includes(q.get('team') ?? ''))
    || (q.has('keeper') && !/^[1-9]\d{0,8}$/.test(q.get('keeper') ?? ''))) return null;
  const filters = new URLSearchParams(q);
  filters.delete('locale');
  filters.delete('format');
  return filters;
}
