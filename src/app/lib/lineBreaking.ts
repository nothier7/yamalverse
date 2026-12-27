import { postMatch } from './postMatch.ts';
import details from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
import passing from '../../../scripts/backfills/fotmob-line-breaks.json' with { type: 'json' };
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { analysis } from './reportLinks.ts';
import { shotSource } from './shotMap.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export const linePath = analysis.lines.path;
const byId = new Map([...details.reports, ...postMatch.detail].map(r => [r.id, r]));
const denominators = new Map(passing.reports.map(r => [r.id, r]));
type Filters = ReportFilters & { fixture: number | null };

function entry(game: MatchLogRow) {
  const source = shotSource(game);
  const detail = byId.get(game.id);
  const count = detail?.line_breaking_passes;
  const verified = source && detail && detail.date === source.date && detail.url === source.url;
  const passes = verified && count != null && Number.isSafeInteger(count) && count >= 0 ? count : null;
  const row = denominators.get(game.id);
  const context = row && row.date === game.date && row.url === source?.url && row.line_breaking_passes === passes ? row : null;
  return { game, passes, url: verified ? source.url : null, minutes: context?.minutes_played ?? null, context };
}

export function summarize(entries: readonly { minutes: number | null; passes: number | null }[]) {
  let total = 0, covered = 0, minutes = 0, timed = 0;
  for (const { passes, minutes: played } of entries) {
    if (passes === null) continue;
    total += passes;
    covered++;
    if (played != null && Number.isFinite(played) && played > 0) {
      minutes += played;
      timed += passes;
    }
  }
  return { count: entries.length, covered, total: covered ? total : null, minutes, per90: minutes ? timed * 90 / minutes : null };
}

export function lineReport(rows: readonly MatchLogRow[], query: URLSearchParams) {
  const scope = reportScope(rows, query);
  const entries = scope.games.map(entry);
  const selected = entries.find(e => String(e.game.id) === query.get('fixture'));
  const filters: Filters = { ...scope.filters, fixture: selected?.game.id ?? null };
  const summary = summarize(selected ? [selected] : entries);
  const ranked = entries.filter((e): e is typeof e & { passes: number } => e.passes !== null)
    .sort((a, b) => b.passes - a.passes || b.game.date.localeCompare(a.game.date) || b.game.id - a.game.id);
  const focus = ranked.find(e => e === selected);
  const bars = ranked.slice(0, 5);
  if (focus && !bars.includes(focus)) bars[4] = focus;
  return { ...scope, filters, entries, selected, summary, bars };
}

export type LineReport = ReturnType<typeof lineReport>;

export function lineParams(filters: Filters) {
  const q = reportParams(filters);
  if (filters.fixture) q.set('fixture', String(filters.fixture));
  return q;
}

export function lineHref(locale: SiteLanguage, filters: Filters) {
  const q = lineParams(filters);
  return (localizedPath(linePath, locale) ?? linePath) + (q.size ? '?' + q : '');
}

export function lineImage(locale: SiteLanguage, filters: Filters, square = false) {
  const q = lineParams(filters);
  q.set('locale', locale);
  if (square) q.set('format', 'square');
  return linePath + '/chart?' + q;
}

export function chartQuery(q: URLSearchParams) {
  const keys = ['team', 'period', 'competition', 'fixture', 'locale', 'format'];
  if (q.toString().length > 220 || [...q.keys()].some(key => !keys.includes(key) || !q.get(key) || q.getAll(key).length !== 1)
    || (q.has('format') && q.get('format') !== 'square')
    || (q.has('team') && !['club', 'international'].includes(q.get('team') ?? ''))
    || (q.has('fixture') && !/^[1-9]\d{0,8}$/.test(q.get('fixture') ?? ''))) return null;
  const filters = new URLSearchParams(q);
  filters.delete('locale');
  filters.delete('format');
  return filters;
}
