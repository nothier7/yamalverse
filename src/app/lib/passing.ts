import type { Locale } from './locale';
import type { SiteLanguage } from './siteLanguages';
import { archivePasses } from './matchConfidence.ts';
import type { PassingRow } from './queries/getMatchLog';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';

type Source = 'archive' | 'pitchapi';
type Filters = ReportFilters & { source?: Source };
type Pair = { passes: number; carries: number };

export function passingParams({ source, ...filters }: Filters) {
  const query = reportParams(filters);
  if (source) query.set('source', source);
  return query;
}

export function passingHref(locale: Locale, filters: Filters) {
  const path = locale === 'es' ? '/es/pases' : '/passing';
  const params = passingParams(filters);
  return params.size ? path + '?' + params : path;
}

export function passingImage(locale: Locale, filters: Filters) {
  const params = new URLSearchParams({ locale });
  passingParams(filters).forEach((value, key) => params.set(key, value));
  return '/passing/chart?' + params;
}

function count(n: number | null): n is number {
  return n !== null && Number.isSafeInteger(n) && n >= 0;
}

type ProgressionRow = Pick<PassingRow, 'id' | 'progressive_passes' | 'progressive_carries'
  | 'pitchapi_match_id' | 'pitchapi_progressive_passes' | 'pitchapi_progressive_carries'>;

export function progressPair(row: ProgressionRow, source: Source): Pair | null {
  const pitch = source === 'pitchapi';
  if (pitch && !row.pitchapi_match_id) return null;
  const passes = pitch ? row.pitchapi_progressive_passes : archivePasses(row);
  const carries = pitch ? row.pitchapi_progressive_carries : row.progressive_carries;
  return count(passes) && count(carries) ? { passes, carries } : null;
}

const progressionText = {
  en: { passes: 'Progressive passes', carries: 'Progressive carries', archive: 'Archive' },
  es: { passes: 'Pases progresivos', carries: 'Conducciones progresivas', archive: 'Archivo' },
  fr: { passes: 'Passes progressives', carries: 'Courses progressives avec le ballon', archive: 'Archives' },
  pt: { passes: 'Passes progressivos', carries: 'Conduções progressivas', archive: 'Arquivo' },
  ca: { passes: 'Passades progressives', carries: 'Conduccions progressives', archive: 'Arxiu' },
};

export function matchProgression(row: ProgressionRow, locale: SiteLanguage) {
  const { passes, carries } = progressionText[locale];
  const pitch = progressPair(row, 'pitchapi');
  const archive = archivePasses(row);
  const showArchive = !pitch || archive !== null || row.progressive_carries !== null;
  const suffix = pitch ? ' · ' + progressionText[locale].archive : '';
  return [
    ...(pitch ? [
      { label: passes + ' · PitchAPI', value: pitch.passes },
      { label: carries + ' · PitchAPI', value: pitch.carries },
    ] : []),
    ...(showArchive ? [
      { label: passes + suffix, value: archive },
      { label: carries + suffix, value: row.progressive_carries },
    ] : []),
  ];
}

function completion(rows: readonly PassingRow[]) {
  let completed = 0, attempted = 0, minutes = 0, games = 0;
  for (const row of rows) {
    const { passes_completed: made, passes_attempted: total } = row;
    if (!count(made) || !count(total) || made > total || !row.minutes || row.minutes < 0) continue;
    games++;
    completed += made;
    attempted += total;
    minutes += row.minutes;
  }
  return { completed, attempted, games, minutes, accuracy: attempted ? 100 * completed / attempted : null,
    per90: minutes ? 90 * completed / minutes : null };
}

function progression(rows: readonly PassingRow[], source: Source) {
  const matches = rows.flatMap(row => {
    const pair = progressPair(row, source);
    return pair && row.minutes && row.minutes > 0 ? [{ row, minutes: row.minutes, ...pair }] : [];
  });
  const total = matches.reduce((t, m) => ({
    passes: t.passes + m.passes, carries: t.carries + m.carries, minutes: t.minutes + m.minutes,
  }), { passes: 0, carries: 0, minutes: 0 });
  const rates = total.minutes ? { passes: total.passes * 90 / total.minutes, carries: total.carries * 90 / total.minutes } : null;
  return { total, rates, matches };
}

export function passingReport(rows: readonly PassingRow[], params: URLSearchParams) {
  const { filters: common, games, series: groups, competitions } = reportScope(rows, params);
  const pitchapi = progression(games, 'pitchapi');
  const archive = progression(games, 'archive');
  const requested = params.get('source');
  const filters: Filters = requested === 'archive' || requested === 'pitchapi' ? { ...common, source: requested } : common;
  const source: Source = filters.source ?? (pitchapi.matches.length ? 'pitchapi' : 'archive');
  const selected = source === 'archive' ? archive : pitchapi;
  const series = groups.map(({ rows: segment, ...period }) => {
    const { rates, matches } = progression(segment, source);
    return { ...period, rates, coverage: matches.length, games: segment.length, accuracy: completion(segment).accuracy };
  });
  const best = [...selected.matches].sort((a, b) => b.passes - a.passes || b.carries - a.carries
    || b.row.date.localeCompare(a.row.date)).slice(0, 6);
  return { games: games.length, source, filters, competitions, series, best, completion: completion(games),
    samples: { archive: archive.matches.length, pitchapi: pitchapi.matches.length },
    covered: selected.matches.length, rates: selected.rates, total: selected.total,
    recent: selected.matches.slice(-8).reverse() };
}
export type PassingReport = ReturnType<typeof passingReport>;
