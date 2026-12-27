import { pitchCompetitions } from './pitchMaps.ts';
import { isSiteLanguage, localizedPath, type SiteLanguage } from './siteLanguages.ts';
import type { ChemistryArchive, ChemistryGame } from './chemistryData.ts';

export type ChemistryFilters = { competition: string; period: string; fixture: string; partner: string };
export type Partner = { id: string; name: string; sent: number; received: number; total: number; games: number };
const codes = Object.entries(pitchCompetitions);
const keys = ['competition', 'period', 'fixture', 'partner'] as const;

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
  const periods = [...new Set(pool.map(periodOf))].reverse();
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
  const ranking = [...byId.values()].sort((a,b) => b.total - a.total || Number(a.id) - Number(b.id));
  const leader = ranking.at(0);
  if (!leader) return null;
  const requested = byId.get(query.get('partner') ?? '');
  const selected = requested ?? leader;
  const filters = { competition, period, fixture: match ? String(match.id) : '', partner: requested?.id ?? '' };
  const games = scope.flatMap(game => {
    const link = game.links.find(([id]) => selected.id === id);
    return link ? [{ game, sent: link[1], received: link[2], total: link[1] + link[2] }] : [];
  }).sort((a,b) => b.total - a.total || b.game.date.localeCompare(a.game.date));
  const nodes = ranking.slice(0, 6);
  if (!nodes.includes(selected)) nodes[5] = selected;
  return { available, tournament, periods, seasons, sample, match, filters, ranking, nodes, selected,
    peak: leader.total, count: scope.length, games };
}

export type PartnerReport = NonNullable<ReturnType<typeof partnerReport>>;

export function readChemistryChart(archive: ChemistryArchive, url: URL) {
  const q = url.searchParams;
  const locale = q.get('locale');
  const allowed: string[] = [...keys, 'locale', 'format'];
  if (url.search.length > 132 || !isSiteLanguage(locale) || (q.has('format') && q.get('format') !== 'square') ||
    [...q.keys()].some(key => !allowed.includes(key) || !q.get(key) || q.getAll(key).length !== 1) ||
    ['fixture', 'partner'].some(key => q.has(key) && !/^[1-9]\d{0,8}$/.test(q.get(key) ?? '')) ||
    (q.has('competition') && !codes.some(([k]) => k === q.get('competition'))) ||
    (q.has('period') && !/^20\d\d(-\d\d)?$/.test(q.get('period') ?? ''))) return { status: 400 } as const;
  const report = partnerReport(archive, q);
  if (!report || keys.some(k => (q.get(k) ?? '') !== report.filters[k])) return { status: 404 } as const;
  return { status: 200, report, locale, square: q.get('format') === 'square' } as const;
}
