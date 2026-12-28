import { matchScope, type MatchScope } from './matchArchive.ts';
import { readMatchRating } from './matchSummary.ts';
import { getOpponentPeriods, normalizeOpponentName, opponentSearchNames, profileForOpponent } from './opponents.ts';
import type { ProgressionPeriod } from './progression.ts';
import type { MatchLogRow, PerformanceRow } from './queries/getMatchLog';
import { shareUrl } from './engagement.ts';
import { extraLanguages } from './extraRoutes.ts';
import { teamName } from './footballNames.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export type BigGameMatch = Pick<MatchLogRow,
  'id' | 'date' | 'team' | 'type' | 'opponent' | 'competition' | 'round' | 'season' | 'year'
  | 'result_score' | 'minutes' | 'goals' | 'assists' | 'rating'
> & Partial<Pick<PerformanceRow,
  'take_ons_successful' | 'key_passes' | 'big_chances_created' | 'fouls_drawn' | 'duels_won' | 'duels_attempted'
>>;

type SnapshotBase = {
  source: string;
  ranks: Readonly<Record<string, number>>;
};
export type RankingSnapshot = SnapshotBase & (
  | { kind: 'uefa'; season: string; edition: string }
  | { kind: 'fifa'; published: string; through: string }
);
type RankEvidence = { rank: number; source: string; edition: string; system: 'UEFA' | 'FIFA' };
export type BigGameEntry = {
  match: BigGameMatch; knockout: string | null; rank: RankEvidence | null;
  searchTerms?: ReturnType<typeof bigGameTerms>;
};
export const RANK_THRESHOLDS = [10, 15, 20] as const;
export type RankThreshold = (typeof RANK_THRESHOLDS)[number];
export type BigGameView = 'all' | 'knockout' | 'ranked';
export const ROUND_FILTERS = [
  { value: 'quarter-finals', group: 'exact', stages: ['Quarter-final'] },
  { value: 'semi-finals', group: 'exact', stages: ['Semi-final'] },
  { value: 'finals', group: 'exact', stages: ['Final'] },
  { value: 'quarter-finals-onward', group: 'onward', stages: ['Quarter-final', 'Semi-final', 'Final'] },
  { value: 'semi-finals-onward', group: 'onward', stages: ['Semi-final', 'Final'] },
] as const;
type RoundFilter = (typeof ROUND_FILTERS)[number];

export function readBigGameRound(value: string | null) {
  return ROUND_FILTERS.find((round) => round.value === value);
}

const KNOCKOUT_COMPETITIONS = new Set([
  'Champions Lg', 'Copa del Rey', 'Supercopa de Espana', 'FIFA World Cup', 'UEFA Euro',
  'UEFA Nations League', 'WCQ', 'UEFA Euro Qualifying',
]);
const ORDINAL_ROUNDS = new Map([
  ['first round', 'First round'], ['second round', 'Second round'], ['third round', 'Third round'],
  ['fourth round', 'Fourth round'], ['fifth round', 'Fifth round'], ['sixth round', 'Sixth round'],
]);
const OPPONENT_ALIASES: Readonly<Record<string, string>> = {
  'b dortmund': 'dortmund',
  'borussia dortmund': 'dortmund',
  'internazionale': 'inter',
  'inter milan': 'inter',
  'paris': 'psg',
  'real betis': 'betis',
  'shakhtar donetsk': 'shaktar',
  'turkiye': 'turkey',
  'cabo verde': 'cape verde',
  'czech republic': 'czechia',
};

export function rankingTeamKey(name: string) {
  const key = normalizeOpponentName(name).replace(/\./g, '');
  const profile = profileForOpponent(key, 'Club');
  if (profile) return normalizeOpponentName(profile.name);
  return Object.hasOwn(OPPONENT_ALIASES, key) ? OPPONENT_ALIASES[key] : key;
}

export function knockoutStage({ competition, round }: Pick<BigGameMatch, 'competition' | 'round'>) {
  if (!competition || !round || !KNOCKOUT_COMPETITIONS.has(competition)) return null;
  const key = round.toLowerCase().trim().replace(/[-–—]+/g, ' ').replace(/\s+/g, ' ');
  if (/^quarter\s?finals?$/.test(key)) return 'Quarter-final';
  if (/^semi\s?finals?$/.test(key)) return 'Semi-final';
  if (/^finals?$/.test(key)) return 'Final';
  const size = /^(?:round of|last) (8|16|32|64|128)$/.exec(key)?.[1];
  if (size) return size === '8' ? 'Quarter-final' : `Round of ${size}`;
  if (/^(?:knockout(?: phase)? |qualifying )?play\s?offs?$/.test(key)) return 'Play-off';
  if (/^(?:first |second )?knockout round$/.test(key)) return round.trim();
  return competition === 'Copa del Rey' ? ORDINAL_ROUNDS.get(key) ?? null : null;
}

export function rankForMatch(match: BigGameMatch, snapshots: readonly RankingSnapshot[]): RankEvidence | null {
  if (!match.opponent) return null;
  const key = rankingTeamKey(match.opponent);
  const snapshot = snapshots.find((row) => row.kind === 'uefa'
    ? match.type === 'Club' && row.season === match.season
    : match.type === 'International' && row.published < match.date && match.date <= row.through);
  const rank = snapshot && Object.hasOwn(snapshot.ranks, key) ? snapshot.ranks[key] : null;
  if (!snapshot || !rank) return null;
  return snapshot.kind === 'uefa'
    ? { rank, source: snapshot.source, edition: snapshot.edition, system: 'UEFA' }
    : { rank, source: snapshot.source, edition: snapshot.published, system: 'FIFA' };
}

export function classifyBigGames(matches: readonly BigGameMatch[], snapshots: readonly RankingSnapshot[]) {
  return matches.map((match): BigGameEntry => ({
    match, knockout: knockoutStage(match), rank: rankForMatch(match, snapshots),
  })).sort((a, b) => b.match.date.localeCompare(a.match.date) || b.match.id - a.match.id);
}

export function selectBigGames(entries: readonly BigGameEntry[], view: BigGameView, threshold: RankThreshold, round?: RoundFilter) {
  return entries.filter(({ knockout, rank }) => {
    if (round && !round.stages.some((stage) => stage === knockout)) return false;
    const ranked = rank !== null && rank.rank <= threshold;
    return view === 'knockout' ? knockout !== null : view === 'ranked' ? ranked : knockout !== null || ranked;
  });
}

export type BigGameFilters = {
  scope: MatchScope;
  active: ProgressionPeriod;
  query: string;
  round: RoundFilter | undefined;
  cutoff: RankThreshold;
  view: BigGameView;
};

const searchLanguages = ['es', ...extraLanguages] as const;

export function bigGameTerms(match: BigGameMatch) {
  const { opponent, type } = match;
  if (!opponent) return null;
  const name = profileForOpponent(opponent, type)?.name ?? opponent;
  return { key: rankingTeamKey(opponent), names: [...new Set([...opponentSearchNames(opponent, type),
    ...searchLanguages.map(lang => normalizeOpponentName(teamName(name, lang)))])] };
}

export function getBigGameSelection(entries: readonly BigGameEntry[], params: URLSearchParams) {
  const options = getOpponentPeriods(entries.map(({ match }) => match), 'all');
  const scope = matchScope(params.get('team'));
  const period = params.get('period');
  const season = scope !== 'International' && options.seasons.find((value) => period === `season:${value}`);
  const year = scope !== 'Club' && options.years.find((value) => period === `year:${value}`);
  const active: ProgressionPeriod = season ? { kind: 'season', value: season }
    : year ? { kind: 'year', value: year } : { kind: 'all' };
  const mode = params.get('view');
  const view = mode === 'ranked' || mode === 'knockout' ? mode : 'all';
  const cutoff = RANK_THRESHOLDS.find((rank) => String(rank) === params.get('top')) ?? 10;
  const round = readBigGameRound(params.get('round'));
  const query = params.get('q')?.slice(0, 80).trim() ?? '';
  const search = normalizeOpponentName(query);
  const searchKey = rankingTeamKey(query);
  const filtered = entries.filter(({ match, searchTerms }) => {
    if (scope !== 'all' && match.type !== scope) return false;
    if (active.kind === 'season' && (match.type !== 'Club' || active.value !== match.season)) return false;
    if (active.kind === 'year' && (match.type !== 'International' || active.value !== match.year)) return false;
    if (!search) return true;
    const terms = searchTerms ?? bigGameTerms(match);
    return terms && (terms.key === searchKey || terms.names.some(name => name.includes(search)));
  });
  const filters: BigGameFilters = { scope, active, query, round, cutoff, view };
  return {
    options, filters, pool: filtered,
    qualifying: selectBigGames(filtered, view, cutoff, round),
    rankedCounts: RANK_THRESHOLDS.map((top) => ({
      top, count: selectBigGames(filtered, 'ranked', top, round).length,
    })),
  };
}

export function bigGameParams({ scope, active, query, round, cutoff, view }: BigGameFilters) {
  const params = new URLSearchParams();
  if (scope !== 'all') params.set('team', scope.toLowerCase());
  if (active.kind !== 'all') params.set('period', `${active.kind}:${active.value}`);
  if (query) params.set('q', query);
  if (round) params.set('round', round.value);
  if (cutoff !== 10) params.set('top', String(cutoff));
  if (view !== 'all') params.set('view', view);
  return params;
}

export function bigGamesPath(locale: SiteLanguage) {
  const path = localizedPath('/big-games', locale);
  if (!path) throw new Error('No Big Games path for ' + locale);
  return path;
}

export function bigGameRecordUrl(filters: BigGameFilters, locale: SiteLanguage = 'en') {
  return shareUrl(bigGamesPath(locale), bigGameParams(filters));
}

export function summarizeBigGameRatings(matches: readonly Pick<BigGameMatch, 'rating'>[]) {
  let sumInHundredths = 0;
  let count = 0;
  for (const { rating } of matches) {
    const value = readMatchRating(rating);
    if (value === null) continue;
    sumInHundredths += Math.round(value * 100);
    count += 1;
  }
  return { average: count ? sumInHundredths / (100 * count) : null, count };
}
