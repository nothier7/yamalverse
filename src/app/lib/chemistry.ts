import { pitchCompetitions } from './pitchMaps.ts';
import { isSiteLanguage, localizedPath, type SiteLanguage } from './siteLanguages.ts';
import type { ChemistryArchive, ChemistryGame } from './chemistryData.ts';

export type ChemistryFilters = { competition: string; period: string; fixture: string; partner: string; direction: '' | 'sent' | 'received' };
export type Partner = { id: string; name: string; sent: number; received: number; total: number; games: number };
const codes = Object.entries({ ...pitchCompetitions, wc: 'FIFA World Cup' });
const keys = ['competition', 'period', 'fixture', 'partner', 'direction'] as const;

export function partnerParams(filters: ChemistryFilters) {
  const p = new URLSearchParams();
  for (const key of keys) if (filters[key]) p.set(key, filters[key]);
  return p;
}

export function partnerHref(lang: SiteLanguage, filters: ChemistryFilters) {
  const params = partnerParams(filters);
  return (localizedPath('/chemistry', lang) ?? '/chemistry') + (params.size ? '?' + params : '');
}

export function partnerImage(lang: SiteLanguage, filters: ChemistryFilters, square = false) {
  const params = partnerParams(filters);
  params.set('locale', lang);
  if (square) params.set('format', 'square');
  return '/chemistry/chart?' + params;
}

function season(date: string) {
  const year = Number(date.slice(0, 4)) - Number(date.slice(5, 7) < '08');
  return year + '-' + String(year + 1).slice(-2);
}

export function partnerReport(archive: ChemistryArchive, query: Pick<URLSearchParams, 'get'>) {
  const available = codes.filter(([, name]) => archive.games.some(g => g.competition === name));
  const [competition, tournament] = available.find(([code]) => code === query.get('competition')) ?? ['', ''];
  const pool = tournament ? archive.games.filter(g => g.competition === tournament) : archive.games;
  const seasons = !competition || competition === 'ucl';
  const periodOf = (game: ChemistryGame) => seasons ? season(game.date) : game.date.slice(0, 4);
  const periods = [...new Set(pool.map(periodOf))].sort().reverse();
  const period = periods.find(key => key === query.get('period')) ?? '';
  const sample = period ? pool.filter(g => periodOf(g) === period) : pool;
  const match = sample.find(g => String(g.id) === query.get('fixture'));
  const scope = match ? [match] : sample;
  const byId = new Map<string, Partner>();
  for (const game of scope) {
    for (const [id, sent, received] of game.links) {
      const pair = byId.get(id) ?? { id, name: archive.players[id], sent: 0, received: 0, total: 0, games: 0 };
      pair.sent += sent;
      pair.received += received;
      pair.total += sent + received;
      pair.games++;
      byId.set(id, pair);
    }
  }
  const requestedDirection = query.get('direction');
  const direction = requestedDirection === 'sent' || requestedDirection === 'received' ? requestedDirection : '';
  const metric = direction || 'total';
  const ranking = [...byId.values()].sort((a,b) => b[metric] - a[metric] || b.total - a.total ||
    a.id.length - b.id.length || a.id.localeCompare(b.id));
  const leader = ranking.at(0);
  if (!leader) return null;
  const requested = byId.get(query.get('partner') ?? '');
  const selected = requested ?? leader;
  const filters: ChemistryFilters = { competition, period, fixture: match ? String(match.id) : '', partner: requested?.id ?? '', direction };
  const games = scope.flatMap(game => {
    const link = game.links.find(([id]) => selected.id === id);
    return link ? [{ game, sent: link[1], received: link[2], total: link[1] + link[2] }] : [];
  }).sort((a,b) => b[metric] - a[metric] || b.total - a.total || b.game.date.localeCompare(a.game.date));
  const nodes = ranking.slice(0, 6);
  if (!nodes.includes(selected)) nodes[5] = selected;
  const recent = games.toSorted((a, b) => a.game.date.localeCompare(b.game.date)).slice(-8);
  const fifa = scope.filter(game => game.provider === 'FIFA').length;
  const missing = scope.find(game => game.unassigned > 0);
  const coverage = { fifa, uefa: scope.length - fifa, missing };
  const totals = ranking.reduce((sum, pair) => ({
    sent: sum.sent + pair.sent, received: sum.received + pair.received, total: sum.total + pair.total,
  }), { sent: 0, received: 0, total: 0 });
  return { available, tournament, periods, seasons, sample, match, filters, ranking, nodes, selected, recent,
    coverage, totals, metric, peak: Math.max(...ranking.map(pair => pair.total)), count: scope.length, games } as const;
}

export type PartnerReport = NonNullable<ReturnType<typeof partnerReport>>;

export function readPartnerSelection(archive: ChemistryArchive, query: Pick<URLSearchParams, 'get' | 'getAll'>) {
  const report = partnerReport(archive, query);
  if (!report || keys.some(key => query.getAll(key).length > 1 || (query.get(key) ?? '') !== report.filters[key])) return null;
  return report;
}

export function passingCombinationHref(archive: ChemistryArchive, lang: SiteLanguage,
  filters?: { competition: string; period: string | null }) {
  const code = codes.find(([, name]) => name === filters?.competition)?.[0];
  const query = new URLSearchParams();
  if (code) {
    query.set('competition', code);
    const period = filters?.period?.split(':')[1];
    if (period) query.set('period', period.replace('/', '-'));
  }
  const report = partnerReport(archive, query);
  return report ? partnerHref(lang, report.filters) : localizedPath('/chemistry', lang) ?? '/chemistry';
}

export function readChemistryChart(archive: ChemistryArchive, url: URL) {
  const q = url.searchParams;
  const locale = q.get('locale');
  const allowed: string[] = [...keys, 'locale', 'format'];
  if (url.search.length > 132 || !isSiteLanguage(locale) || (q.has('format') && q.get('format') !== 'square') ||
    [...q.keys()].some(key => !allowed.includes(key) || !q.get(key) || q.getAll(key).length !== 1) ||
    (q.has('fixture') && !/^[1-9]\d{0,8}$/.test(q.get('fixture') ?? '')) ||
    (q.has('partner') && !/^(?:[1-9]\d{0,8}|wc26-[1-9]\d?)$/.test(q.get('partner') ?? '')) ||
    (q.has('direction') && !['sent', 'received'].includes(q.get('direction') ?? '')) ||
    (q.has('competition') && !codes.some(([k]) => k === q.get('competition'))) ||
    (q.has('period') && !/^20\d\d(-\d\d)?$/.test(q.get('period') ?? ''))) return { status: 400 } as const;
  const report = readPartnerSelection(archive, q);
  if (!report) return { status: 404 } as const;
  return { status: 200, report, locale, square: q.get('format') === 'square' } as const;
}
