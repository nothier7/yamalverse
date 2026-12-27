import { postMatch } from './postMatch.ts';
import details from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
import assists from '../../../scripts/backfills/assist-recipients.json' with { type: 'json' };
import context from '../../../scripts/backfills/goal-context.json' with { type: 'json' };
import { shotSource } from './shotMap.ts';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { analysis } from './reportLinks.ts';
import { identities, conflictingCredits } from './goalCombinationsEvidence.ts';
import type { MatchLogRow } from './queries/getMatchLog';

const byFixture = new Map([...details.reports, ...postMatch.detail].map(row => [row.id, row]));
const receivers = new Map([...assists.reports, ...postMatch.recipients].map(row => [row.id, row]));
const missing = new Map(context.reports.map(row => [row.eventId, row]));
export const toPartner = new Map(identities.map(p => [p.espn, String(p.fotmob)]));
export const spellings = new Map([
  [1404415, 'Fermín López'], [881771, 'Ferran Torres'], [361757, 'João Cancelo'],
  [178818, 'İlkay Gündoğan'], [794427, 'João Félix'], [940573, 'Eric García'],
]);
export const directions = ['both', 'to-yamal', 'from-yamal'] as const;
type Direction = typeof directions[number];
type Filters = ReportFilters & { partner: string; direction: Direction };
type Partner = { id: string; name: string; received: number; sent: number; count: number };
type Goal = {
  event: number; date: string; opponent: string; match: number; url: string; minute: string;
  time: number; added: number; partner: string;
} & ({ direction: 'to-yamal'; name: string | null; score: string;
       context: string | undefined; contextUrl: string | undefined; disputed: string | undefined;
       alternative: ReturnType<typeof conflictingCredits.get> }
   | { direction: 'from-yamal'; name: string });

export function comboReport(rows: readonly MatchLogRow[], query: URLSearchParams) {
  const scope = reportScope(rows, query);
  const direction = directions.find(d => d === query.get('direction')) ?? 'both';
  const partners = new Map<string, Partner>();
  const all: Goal[] = [];
  let incoming = 0, outgoing = 0;
  for (const game of scope.games) {
    const source = shotSource(game);
    if (!source) continue;
    const fixture = { date: game.date, opponent: source.opponent, match: game.id };
    const detail = byFixture.get(game.id);
    if (detail && detail.date === game.date && source.url === detail.url &&
        source.goals === detail.goals.length && game.goals === detail.goals.length) {
      incoming++;
      for (const g of detail.goals) {
        const name = g.assistPlayerId && g.assistName ? spellings.get(g.assistPlayerId) ?? g.assistName : null;
        const [home, away] = g.score;
        const note = missing.get(g.eventId);
        const extra = note && note.id === game.id && note.date === game.date && !name ? note : undefined;
        all.push({ ...fixture, event: g.eventId, direction: 'to-yamal', url: detail.url, time: g.time, added: g.added ?? 0,
          minute: String(g.time) + (g.added ? '+' + g.added : '') + '′',
          score: (detail.home ? [home, away] : [away, home]).join('–'), partner: name ? String(g.assistPlayerId) : 'none', name,
          context: extra?.context, contextUrl: extra?.sources[0],
          disputed: extra?.disputed ? extra.sources[1] : conflictingCredits.get(g.eventId)?.espn,
          alternative: conflictingCredits.get(g.eventId) });
      }
    }
    const recipients = receivers.get(game.id);
    if (!recipients && game.assists === 0 && game.date <= assists.through) outgoing++;
    if (!recipients || recipients.date !== game.date || recipients.team !== game.team ||
        recipients.opponent !== game.opponent || recipients.score !== source.score ||
        recipients.goals.length !== game.assists || recipients.assists !== game.assists) continue;
    outgoing++;
    for (const g of recipients.goals) {
      const [time, added = 0] = g.minute.replaceAll("'", '').split('+').map(Number);
      all.push({ ...fixture, event: g.eventId, direction: 'from-yamal', url: recipients.url, time, added,
        minute: String(time) + (added ? '+' + added : '') + '′',
        partner: toPartner.get(g.playerId) ?? 'espn-' + g.playerId, name: g.name });
    }
  }
  for (const g of all) {
    if (!g.name) continue;
    const p = partners.get(g.partner) ?? { id: g.partner, name: g.name, received: 0, sent: 0, count: 0 };
    if (g.direction === 'from-yamal') p.sent++;
    else p.received++;
    if (direction === 'both' || direction === g.direction) p.count++;
    partners.set(g.partner, p);
  }
  const ranked = [...partners.values()].filter(p => p.count)
    .sort((a,b) => b.count - a.count || a.name.localeCompare(b.name, 'en'));
  const total = all.filter(g => g.direction === 'to-yamal').length;
  const unknown = all.filter(g => !g.name).length;
  const requested = query.get('partner');
  const selected = ranked.find(p => p.id === requested);
  const partner = selected?.id ?? (requested === 'none' && unknown && direction !== 'from-yamal' ? 'none' : '');
  const filters: Filters = { ...scope.filters, partner, direction };
  const goals = all.filter(g => (!partner || g.partner === partner) && (direction === 'both' || direction === g.direction))
    .sort((a,b) => b.date.localeCompare(a.date) || b.time - a.time || b.added - a.added);
  const covered = direction === 'from-yamal' ? outgoing : direction === 'to-yamal' ? incoming : Math.max(incoming, outgoing);
  return { ...scope, filters, covered, incoming, outgoing, total, credited: total - unknown, sent: all.length - total,
    unknown, ranked, selected, goals };
}

export type ComboReport = ReturnType<typeof comboReport>;

export function comboParams(filters: Filters) {
  const q = reportParams(filters);
  if (filters.partner) q.set('partner', filters.partner);
  if (filters.direction !== 'both') q.set('direction', filters.direction);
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
  const keys = ['team', 'period', 'competition', 'partner', 'direction', 'locale', 'format'];
  if (q.toString().length > 220 || [...q.keys()].some(k => !keys.includes(k) || !q.get(k) || q.getAll(k).length !== 1)
    || (q.has('format') && q.get('format') !== 'square')
    || (q.has('team') && !['club', 'international'].includes(q.get('team') ?? ''))
    || (q.has('direction') && !directions.some(d => d !== 'both' && d === q.get('direction')))
    || (q.has('partner') && !/^(none|(?:espn-)?[1-9]\d{0,8})$/.test(q.get('partner') ?? ''))) return null;
  const query = new URLSearchParams(q);
  query.delete('locale');
  query.delete('format');
  return query;
}
