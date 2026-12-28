import { chanceGame, chanceThrough, recipientName, type ChanceEvent, type ChanceFixture } from './chanceCreationArchive.ts';
import { competitionKey } from './competitionKey.ts';
import { recipientModel, recipientShots } from './recipientShots.ts';
import { buildBigChances } from './bigChanceEvidence.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const chanceSorts = ['chances', 'goals', 'conversion', 'missed', 'unconverted'] as const;
export const chanceTeams = ['all', 'club', 'spain'] as const;
export const chanceViews = ['partners', 'map', 'finishing', 'quality', 'big'] as const;
export const chanceConversionMinimum = 5;
export type ChanceCreationFilters = {
  view: typeof chanceViews[number];
  team: typeof chanceTeams[number];
  period: string;
  competition: string;
  sort: typeof chanceSorts[number];
  player: string;
};

export function chanceCreationParams(filters: ChanceCreationFilters) {
  const params = new URLSearchParams();
  if (filters.view !== 'partners') params.set('view', filters.view);
  if (filters.team !== 'all') params.set('team', filters.team);
  if (filters.period !== 'all') params.set('period', filters.period);
  if (filters.competition !== 'all') params.set('competition', filters.competition);
  if (filters.sort !== 'chances') params.set('sort', filters.sort);
  if (filters.player) params.set('player', filters.player);
  return params;
}

export function chanceCreationPath(locale: SiteLanguage, filters: ChanceCreationFilters) {
  const path = localizedPath('/chance-creation', locale) ?? '/chance-creation';
  const params = chanceCreationParams(filters);
  return params.size ? path + '?' + params : path;
}

function tally(events: ChanceEvent[]) {
  const counts = { goals: 0, missed: 0, saved: 0, blocked: 0, woodwork: 0 };
  for (const { outcome } of events) counts[outcome]++;
  return { ...counts, chances: events.length, unconverted: events.length - counts.goals };
}

export type ChanceCreationPlayer = ReturnType<typeof tally> & {
  id: number; name: string; slug: string; conversion: number;
};

function rank(events: ChanceEvent[], sort: ChanceCreationFilters['sort']) {
  const byRecipient = new Map<number, ChanceEvent[]>();
  for (const event of events) {
    const group = byRecipient.get(event.player) ?? [];
    group.push(event);
    byRecipient.set(event.player, group);
  }
  const players = Array.from(byRecipient, ([id, attempts]) => {
    const name = recipientName(id), counts = tally(attempts);
    const slug = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return { id, name, slug, ...counts, conversion: 100 * counts.goals / counts.chances };
  });
  return players.sort((a, b) => {
    const byVolume = b.chances - a.chances || b.goals - a.goals || a.id - b.id;
    if (sort === 'conversion' && Math.min(a.chances, b.chances) < chanceConversionMinimum) return byVolume;
    return b[sort] - a[sort] || byVolume;
  });
}

type Query = Record<string, string | string[] | undefined>;
type ReportRow = ChanceFixture & { season: string | null; big_chances_created?: number | null };
export type ChanceCreationReport = ReturnType<typeof buildChanceCreationReport>;

export function buildChanceCreationReport(rows: readonly ReportRow[], query: Query = {}) {
  const unique = new Map<number, ReportRow | null>();
  for (const row of rows) unique.set(row.id, unique.has(row.id) ? null : row);
  const seasons = new Set<string>(), years = new Set<string>(), tournaments = new Set<string>();
  const fixtures = [...unique.values()].flatMap(row => {
    if (!row) return [];
    const season = row.season?.replace('/', '-'), year = row.date.slice(0, 4);
    const competition = row.competition && competitionKey(row.competition);
    if (season) seasons.add(season);
    if (year) years.add(year);
    if (competition) tournaments.add(competition);
    const team = row.team === 'Barcelona' ? 'club' : row.team === 'Spain' ? 'spain' : null;
    return [{ row, season, year, competition, team }];
  });
  const periods = [...seasons].sort().reverse().concat([...years].sort().reverse());
  const competitions = [...tournaments].sort();
  const team = chanceTeams.find(t => t === (query.team ?? 'all'));
  const view = chanceViews.find(v => v === (query.view ?? 'partners'));
  const sort = chanceSorts.find(s => s === (query.sort ?? 'chances'));
  const period = ['all', ...periods].find(p => p === (query.period ?? 'all'));
  const competition = ['all', ...competitions].find(c => c === (query.competition ?? 'all'));
  const scope = fixtures.filter(f => (team === 'all' || f.team === team) &&
    (period === 'all' || period === f.season || period === f.year) &&
    (competition === 'all' || competition === f.competition));
  const games = scope.flatMap(f => chanceGame(f.row) ?? []).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const events = games.flatMap(g => g.events);
  const players = rank(events, sort ?? 'chances');
  const selected = players.find(p => p.slug === query.player) ?? null;
  const valid = !!(view && team && sort && period && competition &&
    (query.player === undefined || (view !== 'partners' && query.player === '') || selected));
  const filters: ChanceCreationFilters = {
    view: view ?? 'partners',
    team: team ?? 'all', period: period ?? 'all', competition: competition ?? 'all',
    sort: sort ?? 'chances', player: selected?.slug ?? '',
  };
  const evidence = selected && view === 'partners' ? games.flatMap(game => {
    const attempts = game.events.filter(event => event.player === selected.id);
    return attempts.length ? [{ ...game, events: attempts }] : [];
  }) : [];
  const timeline = valid && view === 'quality' ? scope.map(({ row }) => {
    const game = chanceGame(row);
    const { id, date, team, opponent, season } = row;
    return { id, date, team: team ?? '', opponent: opponent ?? '', season,
      model: game ? recipientModel(id) : null, gap: game?.gap ?? false };
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id) : [];
  const shots = valid && view !== 'partners'
    ? recipientShots(games, players, view === 'map' || view === 'quality' ? selected?.id : undefined) : [];
  const counts = valid && view === 'big' ? games.map(({ id, date, team, opponent, gap }) => ({
    id, date, team, opponent, gap, created: unique.get(id)?.big_chances_created ?? null,
  })) : [];
  return {
    timeline, shots,
    big: valid && view === 'big' ? buildBigChances({ shots, counts, filters }) : null,
    valid, filters, periods, competitions, players, selected, evidence, ...tally(events),
    matches: scope.length, covered: games.length, gaps: games.filter(game => game.gap), through: chanceThrough,
  };
}
