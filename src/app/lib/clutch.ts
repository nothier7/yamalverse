import { postMatch } from './postMatch.ts';
import sequences from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { analysis } from './reportLinks.ts';
import { readMatchScore } from './matchSummary.ts';
import { competitionKey } from './competitionKey.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import type { MatchLogRow } from './queries/getMatchLog';

const fixtures = new Map([...sequences.reports, ...postMatch.sequence].map(row => [row.id, row]));
export const states = ['all', 'level', 'behind', 'equalizer', 'ahead'] as const;
export const kinds = ['all', 'goal', 'assist'] as const;
type State = typeof states[number];
type Kind = typeof kinds[number];
export type ImpactFilters = ReportFilters & { state: State; type: Kind; late: boolean };

export function impactParams(f: ImpactFilters) {
  const q = reportParams(f);
  if (f.state !== 'all') q.set('state', f.state);
  if (f.type !== 'all') q.set('type', f.type);
  if (f.late) q.set('late', '1');
  return q;
}

export function impactHref(locale: SiteLanguage, filters: ImpactFilters) {
  const q = impactParams(filters);
  return (localizedPath(analysis.clutch.path, locale) ?? analysis.clutch.path) + (q.size ? '?' + q : '');
}

export function impactImage(locale: SiteLanguage, filters: ImpactFilters, square = false) {
  const q = impactParams(filters);
  q.set('locale', locale);
  if (square) q.set('format', 'square');
  return analysis.clutch.path + '/chart?' + q;
}

export function impactQuery(q: URLSearchParams) {
  const keys = ['team', 'period', 'competition', 'state', 'type', 'late', 'format', 'locale'];
  if (q.toString().length > 220 || [...q.keys()].some(k => !keys.includes(k) || !q.get(k) || q.getAll(k).length !== 1)
    || (q.has('format') && q.get('format') !== 'square') || (q.has('late') && q.get('late') !== '1')
    || (q.has('team') && !['club', 'international'].includes(q.get('team') ?? ''))
    || (q.has('state') && !states.some(v => v !== 'all' && v === q.get('state')))
    || (q.has('type') && !kinds.some(v => v !== 'all' && v === q.get('type')))) return null;
  const params = new URLSearchParams(q);
  params.delete('locale');
  params.delete('format');
  return params;
}

type Contribution = {
  id: number; match: number; opponent: string; date: string; url: string;
  kind: 'goal' | 'assist'; minute: number; clock: string; before: string; after: string;
  impact: 'level' | 'equalizer' | 'narrow' | 'ahead';
};

export function contributionLog(game: Pick<MatchLogRow,
  'id' | 'date' | 'team' | 'opponent' | 'competition' | 'result_score' | 'goals' | 'assists'>): Contribution[] | null {
  const source = fixtures.get(game.id);
  const score = readMatchScore(game.result_score);
  if (!source || !score || source.date !== game.date || source.team !== game.team || source.opponent !== game.opponent
    || !game.competition || competitionKey(source.competition) !== competitionKey(game.competition)
    || source.score !== score.teamScore + '-' + score.opponentScore) return null;
  let us = 0, them = 0, goals = 0, assists = 0;
  const logs: Contribution[] = [];
  for (const e of source.goals) {
    if (e.side === 'against') {
      them++;
      continue;
    }
    const diff = us - them;
    us++;
    if (e.role !== 'goal' && e.role !== 'assist') continue;
    if (e.role === 'goal') goals++;
    else assists++;
    logs.push({ id: e.event, match: source.id, opponent: source.opponent, date: source.date, url: 'https://www.espn.com/soccer/commentary/_/gameId/' + source.url.split('event=')[1],
      kind: e.role, minute: e.minute, clock: e.minute + (e.added ? '+' + e.added : '') + '′',
      before: (us - 1) + '–' + them, after: us + '–' + them,
      impact: diff === 0 ? 'level' : diff === -1 ? 'equalizer' : diff < -1 ? 'narrow' : 'ahead' });
  }
  return goals === game.goals && assists === game.assists && source.score === us + '-' + them ? logs : null;
}

function matchesState(e: Contribution, state: State) {
  if (state === 'behind') return e.impact === 'narrow' || e.impact === 'equalizer';
  return state === 'all' || state === e.impact;
}

function count(list: Contribution[]) {
  const goals = list.filter(e => e.kind === 'goal').length;
  return { total: list.length, goals, assists: list.length - goals };
}

export function clutchReport(rows: readonly MatchLogRow[], params: URLSearchParams) {
  const scope = reportScope(rows, params);
  const filters: ImpactFilters = {
    ...scope.filters, late: params.get('late') === '1',
    type: kinds.find(k => params.get('type') === k) ?? 'all',
    state: states.find(k => params.get('state') === k) ?? 'all',
  };
  const reviewed = scope.games.map(contributionLog).filter(v => v !== null);
  const all = reviewed.flat().filter(e => (filters.type === 'all' || e.kind === filters.type) &&
    (!filters.late || e.minute > 75));
  const breakdown = states.map(state => ({ state, ...count(all.filter(e => matchesState(e, state))) }));
  const visible = all.filter(e => matchesState(e, filters.state)).reverse();
  const intervals = ['1–15', '16–30', '31–45+', '46–60', '61–75', '76–90+', '91–120+'].map((label, i) => ({
    label, ...count(visible.filter(e => Math.min(6, Math.floor((e.minute - 1) / 15)) === i)),
  }));
  return { ...scope, filters, breakdown, intervals, covered: reviewed.length, visible, summary: count(visible),
    lateCount: visible.filter(e => e.minute > 75).length };
}

export type ClutchReport = ReturnType<typeof clutchReport>;
