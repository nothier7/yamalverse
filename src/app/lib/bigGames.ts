import { readMatchRating } from './matchSummary.ts';
import { normalizeOpponentName } from './opponents.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export type BigGameMatch = Pick<MatchLogRow,
  'id' | 'date' | 'team' | 'type' | 'opponent' | 'competition' | 'round' | 'season' | 'year'
  | 'result_score' | 'minutes' | 'goals' | 'assists' | 'rating'
>;

type SnapshotBase = {
  source: string;
  ranks: Readonly<Record<string, number>>;
};
export type RankingSnapshot = SnapshotBase & (
  | { kind: 'uefa'; season: string; edition: string }
  | { kind: 'fifa'; published: string; through: string }
);
type RankEvidence = { rank: number; source: string; edition: string; system: 'UEFA' | 'FIFA' };
export type BigGameEntry = { match: BigGameMatch; knockout: string | null; rank: RankEvidence | null };
export const RANK_THRESHOLDS = [10, 15, 20] as const;
export type RankThreshold = (typeof RANK_THRESHOLDS)[number];
export type BigGameView = 'all' | 'knockout' | 'ranked';
export const ROUND_FILTERS = [
  { value: 'quarter-finals', label: 'Quarter-finals only', group: 'exact', stages: ['Quarter-final'] },
  { value: 'semi-finals', label: 'Semi-finals only', group: 'exact', stages: ['Semi-final'] },
  { value: 'finals', label: 'Finals only', group: 'exact', stages: ['Final'] },
  { value: 'quarter-finals-onward', label: 'Quarter-finals onward', group: 'onward', stages: ['Quarter-final', 'Semi-final', 'Final'] },
  { value: 'semi-finals-onward', label: 'Semi-finals onward', group: 'onward', stages: ['Semi-final', 'Final'] },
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
  'atletico de madrid': 'atletico madrid',
  'atleti': 'atletico madrid',
  'bayern munchen': 'bayern munich',
  'b dortmund': 'dortmund',
  'borussia dortmund': 'dortmund',
  'internazionale': 'inter',
  'inter milan': 'inter',
  'paris': 'paris s-g',
  'paris saint-germain': 'paris s-g',
  'psg': 'paris s-g',
  'real betis': 'betis',
  'shakhtar donetsk': 'shaktar',
  'turkiye': 'turkey',
  'cabo verde': 'cape verde',
  'czech republic': 'czechia',
};

export function rankingTeamKey(name: string) {
  const key = normalizeOpponentName(name).replace(/\./g, '');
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
