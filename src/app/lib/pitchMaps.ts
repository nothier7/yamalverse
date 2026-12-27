import type { PitchGame } from './pitchMapsData.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const pitchCompetitions = {
  ucl: 'Champions Lg', euro: 'UEFA Euro', nations: 'UEFA Nations League',
  wcq: 'WCQ', euroq: 'UEFA Euro Qualifying',
};
const codes = Object.keys(pitchCompetitions).filter((key): key is keyof typeof pitchCompetitions =>
  Object.hasOwn(pitchCompetitions, key));
export const pitchMetrics = ['recoveries', 'losses'] as const;
export type PitchMetric = typeof pitchMetrics[number];
export type PitchFilters = {
  competition: keyof typeof pitchCompetitions | null;
  period: string | null;
  fixture: number | null;
  metric: PitchMetric;
};

export function pitchParams({ competition, period, fixture, metric }: PitchFilters) {
  const params = new URLSearchParams();
  if (competition) params.set('competition', competition);
  if (period) params.set('period', period);
  if (fixture) params.set('fixture', String(fixture));
  if (metric === 'losses') params.set('metric', metric);
  return params;
}

export function pitchHref(locale: SiteLanguage, filters: PitchFilters) {
  const query = pitchParams(filters);
  return (localizedPath('/pitch-maps', locale) ?? '/pitch-maps') + (query.size ? '?' + query : '');
}

export function pitchImage(locale: SiteLanguage, filters: PitchFilters, square = false) {
  const query = pitchParams(filters);
  query.set('locale', locale);
  if (square) query.set('format', 'square');
  return '/pitch-maps/chart?' + query;
}

export function pitchReport(games: readonly PitchGame[], query: Pick<URLSearchParams, 'get'>) {
  const metric = pitchMetrics.find(key => query.get('metric') === key) ?? 'recoveries';
  const available = codes.filter(code => games.some(g => g.competition === pitchCompetitions[code]));
  const competition = available.find(code => code === query.get('competition')) ?? null;
  const pool = competition ? games.filter(g => g.competition === pitchCompetitions[competition]) : games;
  const bySeason = competition === 'ucl';
  const periodKey = (g: PitchGame) => bySeason && g.season ? g.season.replace('/', '-') : g.date.slice(0, 4);
  const periods = [...new Set(pool.map(periodKey))].reverse();
  const period = periods.find(p => p === query.get('period')) ?? null;
  const sample = period ? pool.filter(g => periodKey(g) === period) : pool;
  const match = sample.find(g => String(g.id) === query.get('fixture'));
  const selected = match ? [match] : sample;
  if (!selected.length) return null;

  const cells = Array<number>(18).fill(0);
  let covered = 0;
  let total = 0;
  for (const g of selected) {
    total += g[metric].total;
    const zones = g[metric].zones;
    if (!zones) continue;
    covered++;
    zones.forEach((count, i) => { cells[i] += count; });
  }
  const mapped = cells.reduce((sum, n) => sum + n, 0);
  const own = cells.reduce((sum, n, i) => sum + (i % 6 < 3 ? n : 0), 0);
  const map = covered ? { cells, mapped, own, opposition: mapped - own, peak: Math.max(...cells) } : null;
  const filters = { competition, period, fixture: match?.id ?? null, metric };
  return { available, periods, bySeason, sample, match, filters, count: selected.length, covered, total, map };
}

export type PitchReport = NonNullable<ReturnType<typeof pitchReport>>;

export function readPitchQuery(query: URLSearchParams) {
  const allowed = ['competition', 'period', 'fixture', 'metric', 'locale', 'format'];
  if ([...query.keys()].some(key => !allowed.includes(key) || query.getAll(key).length > 1)) return null;
  const format = query.get('format');
  const metric = query.get('metric');
  const competition = query.get('competition');
  const fixture = query.get('fixture');
  const period = query.get('period');
  if ((format !== null && format !== 'square') ||
      (metric !== null && !pitchMetrics.some(key => metric === key)) ||
      (competition !== null && !codes.some(code => code === competition)) ||
      (fixture !== null && !/^[1-9]\d{0,8}$/.test(fixture)) ||
      (period !== null && !/^20\d{2}(-\d{2})?$/.test(period))) return null;
  return { square: format === 'square', locale: query.get('locale') };
}

export function pitchColor(metric: PitchMetric, value: number, peak: number) {
  const palette = metric === 'losses'
    ? ['#14233b', '#493149', '#703b47', '#9e4844', '#ff9865', '#ffce86']
    : ['#14233b', '#17405f', '#155574', '#11678d', '#46c1eb', '#9ceaff'];
  const level = peak > 0 ? Math.ceil(5 * Math.sqrt(value / peak)) : 0;
  return { backgroundColor: palette[level], color: level > 3 ? '#0b172a' : level ? '#ffffff' : '#abbfd5' };
}
