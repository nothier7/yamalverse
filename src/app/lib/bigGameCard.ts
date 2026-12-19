import { getTeamCrest } from '../components/teamCrests.ts';
import { rankingTeamKey, type BigGameMatch, type BigGameView, type RankThreshold, type readBigGameRound, type summarizeBigGameRatings } from './bigGames.ts';
import type { HeadToHead } from './headToHead';
import type { ClasicoFilter } from './clasico';
import type { recordSummary } from './competitionRecords';
import type { OpponentProfile } from './opponents';
import type { MatchScope } from './matchArchive';
import { profileForOpponent } from './opponents.ts';
import type { ProgressionPeriod } from './progression';
import type { summarizeTeamMatches } from './teamStats';

export const CARD_HEIGHTS = { Square: 1080, Portrait: 1350, Story: 1920 } as const;
export type CardFormat = keyof typeof CARD_HEIGHTS;

type Selection = {
  matches: readonly BigGameMatch[];
  totals: ReturnType<typeof summarizeTeamMatches>;
  ratings: ReturnType<typeof summarizeBigGameRatings>;
  scope: MatchScope;
  active: ProgressionPeriod;
  view: BigGameView;
  cutoff: RankThreshold;
  round: ReturnType<typeof readBigGameRound>;
  query: string;
};

function contextLabel(scope: MatchScope, active: ProgressionPeriod) {
  if (active.kind === 'season') return `Barcelona · ${active.value}`;
  if (active.kind === 'year') return `Spain · ${active.value}`;
  return scope === 'Club' ? 'Barcelona' : scope === 'International' ? 'Spain' : 'All competitions';
}

function criteriaLabel({ view, cutoff, round }: Selection) {
  if (round) return view === 'ranked' ? `${round.label} vs top ${cutoff} opponents` : round.label;
  if (view === 'ranked') return `Top ${cutoff} opponents`;
  return view === 'knockout' ? 'Knockout games' : `Knockouts or top ${cutoff} opponents`;
}

function opponentName({ opponent, type }: BigGameMatch) {
  return opponent && (profileForOpponent(opponent, type)?.name ?? opponent);
}

export function buildBigGameCard(selection: Selection) {
  const { matches, totals, ratings, scope, active, query } = selection;
  const first = matches[0];
  if (!first) return null;

  const name = opponentName(first);
  const key = name && rankingTeamKey(name);
  const single = key && matches.every(match =>
    match.type === first.type && rankingTeamKey(opponentName(match) ?? '') === key);
  const { appearances, goals, assists, contributions, per90 } = totals;
  return {
    kind: 'Big games' as const,
    context: contextLabel(scope, active),
    criteria: criteriaLabel(selection),
    opponent: single ? `vs ${name}` : query ? `Search: ${query}` : null,
    crest: single ? getTeamCrest(name) : null,
    appearances, goals, assists, contributions, per90,
    average: ratings.average,
    rated: ratings.count,
  };
}

export function matchupCard(profile: OpponentProfile, { totals, ratings }: HeadToHead) {
  const { appearances, goals, assists, contributions, per90 } = totals;
  return {
    kind: 'Head-to-head' as const,
    context: contextLabel(profile.type, { kind: 'all' }),
    criteria: 'Career · All competitions',
    opponent: `vs ${profile.name}`,
    crest: getTeamCrest(profile.name),
    appearances, goals, assists, contributions, per90,
    average: ratings.average, rated: ratings.count,
  };
}

export function clasicoCard(filter: ClasicoFilter, { totals, ratings }: ReturnType<typeof recordSummary>) {
  const scope = filter === 'All' ? 'All competitions' : filter;
  return {
    kind: 'El Clásico' as const,
    context: 'Barcelona',
    criteria: totals.minutes === null ? scope : `${scope} · ${totals.minutes} minutes`,
    opponent: 'vs Real Madrid',
    crest: getTeamCrest('Real Madrid'),
    ...totals,
    average: ratings.average,
    rated: ratings.count,
  };
}

export type BigGameCard = Omit<NonNullable<ReturnType<typeof buildBigGameCard>>, 'kind'> & {
  kind: 'Big games' | 'Head-to-head' | 'Finals' | 'Knockouts' | 'Competition' | 'El Clásico';
};
