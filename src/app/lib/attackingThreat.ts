import possession from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
import finalThird from '../../../scripts/backfills/365scores-final-third-gaps.json' with { type: 'json' };
import { competitionKey } from './competitionKey.ts';
import { readMatchAdvancedStats } from './matchAdvancedStats.ts';
import type { DashboardRow } from './queries/getMatchLog';
import { isSiteLanguage, localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const metrics = ['box', 'third', 'shots', 'key', 'chances', 'dispossessed'] as const;
export const teams = ['all', 'club', 'international'] as const;
export const windows = [5, 10] as const;
export type Metric = typeof metrics[number];
type Team = typeof teams[number];
type Selection = { team: Team; season: string; metric: Metric; window: typeof windows[number] };
type Fixture = Pick<DashboardRow, 'id' | 'date' | 'team' | 'opponent' | 'result_score' | 'competition'
  | 'season' | 'minutes' | 'shots_total' | 'key_passes' | 'big_chances_created' | 'advanced_stats_source_url'>;
type Query = Record<string, string | string[] | undefined>;
const reports = new Map(possession.map(report => [report.id, report]));
const supplements = new Map(finalThird.reports.map(report => [report.id, report]));

function count(value: number | null | undefined) {
  return value != null && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function threatGames(fixtures: readonly Fixture[]) {
  return fixtures.flatMap(row => {
    const { id, date, team, opponent, competition, minutes, result_score } = row;
    if (!opponent || (team !== 'Barcelona' && team !== 'Spain')) return [];
    const score = result_score?.replace('–', '-');
    const matches = (match: Pick<typeof possession[number], 'date' | 'team' | 'opponent' | 'score' | 'competition'>) =>
      date === match.date && team === match.team && opponent === match.opponent &&
      score === match.score && competition && competitionKey(competition) === competitionKey(match.competition);
    const match = reports.get(id);
    const source = match && matches(match) ? match : null;
    const gap = source?.passes_into_final_third === null ? supplements.get(id) : undefined;
    const secondary = gap && matches(gap) && count(gap.passes_into_final_third) !== null ? gap : null;
    const advanced = readMatchAdvancedStats(row, row.advanced_stats_source_url);
    const stats = advanced.kind === 'recorded' ? advanced.stats : null;
    const values = {
      box: count(source?.touches_opp_box), third: count(source?.passes_into_final_third) ?? secondary?.passes_into_final_third ?? null,
      dispossessed: count(source?.dispossessed), shots: count(row.shots_total),
      key: stats?.key_passes ?? null, chances: stats?.big_chances_created ?? null,
    } satisfies Record<Metric, number | null>;
    return [{ id, date, team, opponent, score, competition, minutes, values,
      season: row.season?.replace('/', '-') ?? null, source: source?.url ?? null, thirdSupplement: secondary?.url ?? null }];
  }).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
}

export type ThreatGame = ReturnType<typeof threatGames>[number];

function thirdSources(matches: readonly ThreatGame[]) {
  let fotmob = 0, scores365 = 0;
  for (const game of matches) {
    if (game.values.third === null) continue;
    if (game.thirdSupplement) scores365++;
    else fotmob++;
  }
  return { fotmob, scores365 };
}

export function summary(matches: readonly ThreatGame[], metric: Metric) {
  const known = matches.flatMap(g => g.values[metric] === null ? [] : [g.values[metric]]);
  return { played: matches.length, covered: known.length,
    total: known.length ? known.reduce((a, b) => a + b, 0) : null };
}

export function threatReport(games: readonly ThreatGame[], query: Query) {
  const team = teams.find(key => key === query.team) ?? 'all';
  const metric = metrics.find(key => key === query.metric) ?? 'box';
  const size = windows.find(n => String(n) === query.window) ?? 5;
  const scope = games.filter(g => team === 'all' || g.team === (team === 'club' ? 'Barcelona' : 'Spain'));
  const period = (game: ThreatGame) => team === 'international' ? game.date.slice(0, 4) : game.season;
  const seasons = [...new Set(scope.flatMap(g => period(g) ?? []))].sort().reverse();
  const season = seasons.find(s => s === query.season) ?? 'all';
  const selected = season === 'all' ? scope : scope.filter(g => period(g) === season);
  if (!selected.length) return null;
  const recent = selected.slice(-size);
  const previous = selected.slice(-2 * size, -size);
  const rows = metrics.map(key => {
    const now = summary(recent, key), before = summary(previous, key);
    // Never shift the calendar to replace missing reports with older appearances.
    const change = now.covered === size && before.covered === size && now.total !== null && before.total !== null
      ? now.total - before.total : null;
    return { key, now, before, change, overall: summary(selected, key) };
  });
  const filters: Selection = { team, season, metric, window: size };
  const active = rows[metrics.indexOf(metric)];
  const sample = previous.concat(recent);
  const ceiling = Math.max(1, ...sample.flatMap(g => g.values[metric] ?? []));
  return { rows, active, filters, seasons, sample, ceiling,
    thirdSources: { overall: thirdSources(selected), sample: thirdSources(sample) } };
}

export type ThreatReport = NonNullable<ReturnType<typeof threatReport>>;

export function threatParams(filters: Selection) {
  const query = new URLSearchParams();
  if (filters.team !== 'all') query.set('team', filters.team);
  if (filters.season !== 'all') query.set('season', filters.season);
  if (filters.metric !== 'box') query.set('metric', filters.metric);
  if (filters.window !== 5) query.set('window', String(filters.window));
  return query;
}

export function threatPath(lang: SiteLanguage) {
  return localizedPath('/attacking-threat', lang) ?? '/attacking-threat';
}

export function threatHref(lang: SiteLanguage, filters: Selection) {
  const query = threatParams(filters);
  return threatPath(lang) + (query.size ? '?' + query : '');
}

export function threatImage(lang: SiteLanguage, filters: Selection, square = false) {
  const params = threatParams(filters);
  params.set('locale', lang);
  if (square) params.set('format', 'square');
  return '/attacking-threat/chart?' + params;
}

export function chartOptions(url: URL) {
  const p = url.searchParams;
  const locale = p.get('locale');
  if (!isSiteLanguage(locale) || url.search.length > 128 || new Set(p.keys()).size !== p.size) return null;
  const allowed = ['locale', 'format', 'season', 'metric', 'team', 'window'];
  if ([...p.keys()].some(k => !allowed.includes(k)) || (p.has('format') && p.get('format') !== 'square') ||
      (p.has('team') && !teams.some(team => team === p.get('team'))) ||
      (p.has('metric') && !metrics.some(metric => metric === p.get('metric'))) ||
      (p.has('window') && !windows.some(w => String(w) === p.get('window'))) ||
      !/^(?:all|20\d{2}(?:-\d{2})?)$/.test(p.get('season') ?? 'all')) return null;
  return { locale, square: p.has('format'), query: Object.fromEntries(p) };
}
