import { postMatch } from './postMatch.ts';
import durations from '../../../scripts/backfills/impact-duration.json' with { type: 'json' };
import sequences from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import stints from '../../../scripts/backfills/espn-substitutions.json' with { type: 'json' };
import { teamSheets } from './availability.ts';
import { competitionKey } from './competitionKey.ts';
import { readMatchScore } from './matchSummary.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { analysis } from './reportLinks.ts';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

const changes = new Map([...stints.reports, ...postMatch.substitution].map(g => [g.id, g]));
const scores = new Map([...sequences.reports, ...postMatch.sequence].map(g => [g.id, g]));
const sheets = new Map(teamSheets.map(g => [g.id, g]));
export const roles = ['all', 'start', 'sub'] as const;
export const entries = ['all', 'behind', 'level', 'ahead'] as const;
type Entry = typeof entries[number];
type Choice = { role: 'all' | 'start'; entry: 'all' } | { role: 'sub'; entry: Entry };
export type Filters = ReportFilters & Choice;

export function onOffParams(filters: Filters) {
  const params = reportParams(filters);
  if (filters.role !== 'all') params.set('role', filters.role);
  if (filters.entry !== 'all') params.set('entry', filters.entry);
  return params;
}

export function onOffHref(locale: SiteLanguage, filters: Filters) {
  const params = onOffParams(filters);
  return (localizedPath(analysis.onOff.path, locale) ?? analysis.onOff.path) + (params.size ? '?' + params : '');
}

export function onOffImage(locale: SiteLanguage, filters: Filters, square = false) {
  const params = onOffParams(filters);
  params.set('locale', locale);
  if (square) params.set('format', 'square');
  return analysis.onOff.path + '/chart?' + params;
}

export function onOffQuery(q: URLSearchParams) {
  const keys = ['team', 'period', 'competition', 'role', 'entry', 'locale', 'format'];
  if (q.toString().length > 220 || [...q.keys()].some(k => !keys.includes(k) || !q.get(k) || q.getAll(k).length !== 1)
    || (q.has('team') && !['club', 'international'].includes(q.get('team') ?? ''))
    || (q.has('format') && q.get('format') !== 'square')
    || (q.has('role') && !roles.some(v => v !== 'all' && v === q.get('role')))
    || (q.has('entry') && (q.get('role') !== 'sub' || !entries.some(v => v !== 'all' && v === q.get('entry'))))) return null;
  const params = new URLSearchParams(q);
  params.delete('locale');
  params.delete('format');
  return params;
}

function selection(q: URLSearchParams): Choice {
  const entry = entries.find(e => e === q.get('entry')) ?? 'all';
  if (q.get('role') === 'start') return { role: 'start', entry: 'all' };
  return q.get('role') === 'sub' || entry !== 'all' ? { role: 'sub', entry } : { role: 'all', entry: 'all' };
}

const lengths = new Map(durations.reports.map(g => [g.id, g]));

function nominalMinutes(stint: (typeof stints.reports)[number]) {
  const evidence = lengths.get(stint.id);
  if (evidence && (evidence.match !== stint.match || evidence.finish !== stint.finish)) return null;
  if (stint.finish === 'FULL_TIME') return 90;
  if (stint.finish === 'FINAL_AET') return 120;
  if (stint.finish !== 'FINAL_PEN') return null;
  const value = evidence?.clock
    ? Number.parseInt(evidence.clock, 10) : 'nominalMinutes' in stint ? stint.nominalMinutes : null;
  return value === 90 || value === 120 ? value : null;
}

type Score = { scored: number; conceded: number };
type Side = Score & { minutes: number | null };

function summarize(segments: Side[]) {
  const scored = segments.reduce((sum, v) => sum + v.scored, 0);
  const conceded = segments.reduce((sum, v) => sum + v.conceded, 0);
  const minutes = segments.every(v => v.minutes !== null)
    ? segments.reduce((sum, v) => sum + (v.minutes ?? 0), 0) : null;
  const rates = minutes !== null && minutes >= 90
    ? { scored: scored * 90 / minutes, conceded: conceded * 90 / minutes } : null;
  return { scored, conceded, difference: scored - conceded, minutes, rates };
}

function state({ scored, conceded }: Score) {
  return scored === conceded ? 'level' : scored > conceded ? 'ahead' : 'behind';
}

function appearance(row: MatchLogRow) {
  const record = scores.get(row.id), stint = changes.get(row.id), sheet = sheets.get(row.id);
  const result = readMatchScore(row.result_score);
  if (!result || !record || !stint || !sheet || sheet.id === null || !row.competition ||
      record.date !== row.date || stint.date !== row.date || sheet.date !== row.date ||
      record.team !== row.team || record.opponent !== row.opponent || sheet.opponent !== row.opponent ||
      sheet.team !== row.team || sheet.score !== record.score || competitionKey(record.competition) !== competitionKey(row.competition) ||
      !record.url.endsWith('?event=' + stint.match) || !sheet.url.endsWith('/' + stint.match) ||
      record.score !== result.teamScore + '-' + result.opponentScore) return null;

  const { change } = stint;
  const sub = sheet.selection === 'substitute';
  if (sub !== (change?.action === 'on') || (change && change.action !== 'on' && change.action !== 'off')) return null;
  const length = nominalMinutes(stint);
  const split = change?.goalsBefore ?? record.goals.length;
  if (!Number.isInteger(split) || split < 0 || split > record.goals.length ||
      (change && (!Number.isInteger(change.minute) || change.minute < 0 || change.minute > (length ?? 120)))) return null;

  const on: Side = { scored: 0, conceded: 0, minutes: null };
  const off: Side = { scored: 0, conceded: 0, minutes: null };
  if (length !== null) {
    const before = change?.minute ?? length;
    on.minutes = sub ? length - before : before;
    off.minutes = length - on.minutes;
  }
  let goals = 0, assists = 0;
  for (const [i, event] of record.goals.entries()) {
    const segment = (sub ? i >= split : i < split) ? on : off;
    if (event.side === 'for') segment.scored++;
    else if (event.side === 'against') segment.conceded++;
    else return null;
    if (event.role && (segment === off || event.side !== 'for')) return null;
    if (event.role === 'goal') goals++;
    if (event.role === 'assist') assists++;
  }
  if (result.teamScore !== on.scored + off.scored || result.opponentScore !== on.conceded + off.conceded ||
      goals !== row.goals || assists !== row.assists) return null;
  const end = { scored: result.teamScore, conceded: result.opponentScore };
  return { id: row.id, date: row.date, opponent: record.opponent, on, off, end, goals, assists,
    entry: sub ? state(off) : null, result: state(end),
    clock: change ? change.minute + (change.added ? '+' + change.added : '') + '′' : null,
    url: 'https://www.espn.com/soccer/commentary/_/gameId/' + stint.match };
}

export function onOffReport(rows: readonly MatchLogRow[], q: URLSearchParams) {
  const scope = reportScope(rows, q);
  const filters: Filters = { ...scope.filters, ...selection(q) };
  const covered = scope.games.map(appearance).filter(g => g !== null);
  const subs = covered.filter(g => g.entry !== null);
  const options = { all: covered, start: covered.filter(g => g.entry === null), sub: subs };
  const visible = options[filters.role].filter(g => filters.entry === 'all' || g.entry === filters.entry).reverse();
  return {
    ...scope, filters, covered: covered.length, visible,
    roles: roles.map(role => ({ role, n: options[role].length })),
    entries: entries.map(entry => ({ entry, n: entry === 'all' ? subs.length : subs.filter(g => g.entry === entry).length })),
    on: summarize(visible.map(g => g.on)), off: summarize(visible.map(g => g.off)),
    won: visible.filter(g => g.result === 'ahead').length, drawn: visible.filter(g => g.result === 'level').length,
    lost: visible.filter(g => g.result === 'behind').length,
  };
}

export type OnOff = ReturnType<typeof onOffReport>;
