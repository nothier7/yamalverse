import { postMatch } from './postMatch.ts';
import historic from '../../../scripts/backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from '../../../scripts/backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import { injuryReports, noteByDate } from './availabilityNotes.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export type Status = 'starting' | 'substitute' | 'absent' | 'unused';
type Team = 'Barcelona' | 'Spain';
type Sheet = (typeof historic)[number] | (typeof autumn)[number];
type Entry = { date: string; team: Team; opponent: string; competition: string; score: string; url: string } & (
  | { selection: 'starting' | 'substitute'; id: number }
  | { selection: 'absent' | 'unused'; id: null }
);

function entry(s: Sheet): Entry {
  const { date, team, opponent, competition, score, id, selection, url } = s;
  if (team !== 'Barcelona' && team !== 'Spain') throw Error('Invalid team ' + date);
  const eventId = new URL(url).searchParams.get('event');
  if (!eventId || !/^\d+$/.test(eventId)) throw Error('Invalid match source ' + date);
  const base = {
    date, team, opponent, competition, score,
    url: 'https://www.espn.com/soccer/match/_/gameId/' + eventId,
  } as const;
  if (id !== null && (selection === 'starting' || selection === 'substitute')) return { ...base, selection, id };
  if (id === null && (selection === 'absent' || selection === 'unused')) return { ...base, selection, id };
  throw Error('Inconsistent appearance ' + date);
}

export const teamSheets = [...historic, ...autumn, ...postMatch.sheet].map(entry);
const played = teamSheets.filter(sheet => sheet.id !== null);
export const archiveRevision = played.length + ':' + played.at(-1)?.date;

// A response can be valid JSON but only a slice of the career log. New
// appearances may arrive before their sheet, so require coverage, not equality.
export function coversAppearances(rows: readonly { id: number; date: string }[]) {
  if (rows.length < played.length) return false;
  const dates = new Map<number, string>();
  let previous = '';
  for (const row of rows) {
    if (row.date < previous || dates.has(row.id)) return false;
    dates.set(row.id, row.date);
    previous = row.date;
  }
  return played.every(sheet => dates.get(sheet.id) === sheet.date);
}

const scopes = ['all', 'club', 'international'] as const;
const views = ['fixtures', 'missed', 'injuries'] as const;
type Scope = typeof scopes[number];
type Filters = { team: Scope; season: string; view: typeof views[number] };
export type AvailabilityQuery = Record<string, string | string[] | undefined>;

export function availabilityHref(lang: SiteLanguage, { team, season, view }: Filters) {
  const query = new URLSearchParams();
  if (team !== 'all') query.set('team', team);
  if (season) query.set('season', season);
  if (view !== 'fixtures') query.set('view', view);
  return (localizedPath('/availability', lang) ?? '/availability') + (query.size ? '?' + query : '');
}

// Spain alone uses calendar years. In the combined view, keep summer
// internationals with the club season that preceded the tournament.
function period(row: Entry, scope: Scope) {
  const year = Number(row.date.slice(0, 4));
  if (scope === 'international') return String(year);
  const start = row.date.slice(5, 7) < '08' ? year - 1 : year;
  return start + '-' + String(start + 1).slice(-2);
}

export function summarizeSelection(rows: readonly Entry[]) {
  let streak = 0;
  let longest = 0;
  const counts: Record<Status, number> = { starting: 0, substitute: 0, unused: 0, absent: 0 };
  for (const row of rows) {
    counts[row.selection]++;
    streak = row.selection === 'starting' ? streak + 1 : 0;
    longest = Math.max(longest, streak);
  }
  return { counts, played: counts.starting + counts.substitute, longest, streak };
}

export function availabilityReport(query: AvailabilityQuery, sheets = teamSheets) {
  const team = scopes.find(key => key === query.team) ?? 'all';
  const view = views.find(key => key === query.view) ?? 'fixtures';
  const scope = sheets.filter(row => team === 'all' || row.team === (team === 'club' ? 'Barcelona' : 'Spain'));
  const periods = [...new Set(scope.map(row => period(row, team)))].reverse();
  const season = periods.find(p => p === query.season) ?? (query.season === 'all' ? 'all' : periods[0]);
  const fixtures = scope.filter(row => season === 'all' || period(row, team) === season);
  const injuries = injuryReports.flatMap(note => {
    const missed = fixtures.filter(row => noteByDate.get(row.date) === note);
    const last = missed.at(-1);
    if (!last) return [];
    const next = scope.find(row => row.date > last.date && row.id !== null);
    return [{ note, missed, next }];
  }).reverse();
  const groups = periods.filter(p => season === 'all' || season === p)
    .map(key => ({ key, games: fixtures.filter(row => period(row, team) === key) }));
  return { filters: { team, season, view }, periods, groups, fixtures, injuries, ...summarizeSelection(fixtures) };
}

export function verifiedGap(latest: string, now: number, sheets = teamSheets) {
  const tail = sheets.filter(row => row.date > latest);
  const through = tail.at(-1)?.date;
  if (!through || latest !== sheets.findLast(row => row.id !== null)?.date ||
    now < Date.parse(latest) + 14 * 86400000 || now < Date.parse(through) + 86400000 ||
    now > Date.parse(through) + 31 * 86400000) return null;
  return { count: tail.length, through };
}
