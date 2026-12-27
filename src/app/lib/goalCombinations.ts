import details from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
import { shotSource } from './shotMap.ts';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { analysis } from './reportLinks.ts';
import type { MatchLogRow } from './queries/getMatchLog';

const byFixture = new Map(details.reports.map(row => [row.id, row]));
const spellings = new Map([
  [1404415, 'Fermín López'], [881771, 'Ferran Torres'], [361757, 'João Cancelo'],
  [178818, 'İlkay Gündoğan'], [794427, 'João Félix'], [940573, 'Eric García'],
]);
type Filters = ReportFilters & { partner: string };
type Partner = { id: string; name: string; count: number };

export function comboReport(rows: readonly MatchLogRow[], query: URLSearchParams) {
  const scope = reportScope(rows, query);
  const partners = new Map<string, Partner>();
  let covered = 0;
  const all = scope.games.flatMap(game => {
    const source = shotSource(game);
    const detail = byFixture.get(game.id);
    if (!source || !detail || detail.date !== game.date || source.url !== detail.url ||
        source.goals !== detail.goals.length || game.goals !== detail.goals.length) return [];
    covered++;
    return detail.goals.map(g => {
      const name = g.assistPlayerId && g.assistName ? spellings.get(g.assistPlayerId) ?? g.assistName : null;
      const id = name ? String(g.assistPlayerId) : 'none';
      if (name) partners.set(id, { id, name, count: (partners.get(id)?.count ?? 0) + 1 });
      const [home, away] = g.score;
      return {
        event: g.eventId, date: game.date, opponent: source.opponent, match: game.id, url: detail.url,
        minute: String(g.time) + (g.added ? '+' + g.added : '') + '′',
        score: (detail.home ? [home, away] : [away, home]).join('–'), partner: id, name,
      };
    });
  });
  const ranked = [...partners.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'));
  const unknown = all.filter(g => !g.name).length;
  const requested = query.get('partner') ?? '';
  const selected = partners.get(requested);
  const partner = selected?.id ?? (requested === 'none' && unknown ? 'none' : '');
  const filters: Filters = { ...scope.filters, partner };
  const goals = all.filter(g => !partner || g.partner === partner).reverse();
  return { ...scope, filters, covered, total: all.length, credited: all.length - unknown, unknown, ranked, selected, goals };
}

export type ComboReport = ReturnType<typeof comboReport>;

export function comboParams(filters: Filters) {
  const q = reportParams(filters);
  if (filters.partner) q.set('partner', filters.partner);
  return q;
}
export function comboHref(locale: SiteLanguage, filters: Filters) {
  const q = comboParams(filters);
  return (localizedPath(analysis.pairs.path, locale) ?? analysis.pairs.path) + (q.size ? '?' + q : '');
}
export function comboImage(locale: SiteLanguage, filters: Filters, square = false) {
  const q = comboParams(filters);
  q.set('locale', locale);
  if (square) q.set('format', 'square');
  return analysis.pairs.path + '/chart?' + q;
}

export function comboQuery(q: URLSearchParams) {
  const keys = ['team', 'period', 'competition', 'partner', 'locale', 'format'];
  if (q.toString().length > 220 || [...q.keys()].some(k => !keys.includes(k) || !q.get(k) || q.getAll(k).length !== 1)
    || (q.has('format') && q.get('format') !== 'square')
    || (q.has('team') && !['club', 'international'].includes(q.get('team') ?? ''))
    || (q.has('partner') && !/^(none|[1-9]\d{0,8})$/.test(q.get('partner') ?? ''))) return null;
  const query = new URLSearchParams(q);
  query.delete('locale');
  query.delete('format');
  return query;
}
