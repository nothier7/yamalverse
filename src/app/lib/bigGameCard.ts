import { getTeamCrest } from '../components/teamCrests.ts';
import { rankingTeamKey, type BigGameMatch, type BigGameView, type RankThreshold, type readBigGameRound, type summarizeBigGameRatings } from './bigGames.ts';
import type { HeadToHead } from './headToHead';
import type { ClasicoFilter } from './clasico';
import type { recordSummary } from './competitionRecords';
import type { OpponentProfile } from './opponents';
import type { MatchScope } from './matchArchive';
import { teamEs, type Locale } from './locale.ts';
import { profileForOpponent } from './opponents.ts';
import type { ProgressionPeriod } from './progression';
import type { summarizeTeamMatches } from './teamStats';

export const CARD_HEIGHTS = { Square: 1080, Portrait: 1350, Story: 1920 } as const;
export type CardFormat = keyof typeof CARD_HEIGHTS;

export const CARD_FORMAT_ES: Record<CardFormat, string> = { Square: 'Cuadrado', Portrait: 'Vertical', Story: 'Historia' };

export function cardDecimal(value: number | null, locale: Locale) {
  return value?.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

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

function contextLabel(scope: MatchScope, active: ProgressionPeriod, locale: Locale = 'en') {
  const spain = locale === 'es' ? 'España' : 'Spain';
  if (active.kind === 'season') return `Barcelona · ${active.value}`;
  if (active.kind === 'year') return `${spain} · ${active.value}`;
  if (scope === 'all') return locale === 'es' ? 'Todas las competiciones' : 'All competitions';
  return scope === 'Club' ? 'Barcelona' : spain;
}

function criteriaLabel({ view, cutoff, round }: Selection, locale: Locale) {
  if (locale === 'es') {
    if (round) return view === 'ranked' ? `${round.labelEs} ante rivales del top ${cutoff}` : round.labelEs;
    if (view === 'ranked') return `Rivales del top ${cutoff}`;
    return view === 'knockout' ? 'Eliminatorias' : `Eliminatorias o rivales del top ${cutoff}`;
  }
  if (round) return view === 'ranked' ? `${round.label} vs top ${cutoff} opponents` : round.label;
  if (view === 'ranked') return `Top ${cutoff} opponents`;
  return view === 'knockout' ? 'Knockout games' : `Knockouts or top ${cutoff} opponents`;
}

function opponentName({ opponent, type }: BigGameMatch) {
  return opponent && (profileForOpponent(opponent, type)?.name ?? opponent);
}

export function buildBigGameCard(selection: Selection, locale: Locale = 'en') {
  const es = locale === 'es';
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
    context: contextLabel(scope, active, locale),
    criteria: criteriaLabel(selection, locale),
    opponent: single ? (es ? `vs. ${teamEs(name)}` : `vs ${name}`)
      : query ? `${es ? 'Búsqueda' : 'Search'}: ${query}` : null,
    crest: single ? getTeamCrest(name) : null,
    appearances, goals, assists, contributions, per90,
    average: ratings.average,
    rated: ratings.count,
  };
}

export function matchupCard(profile: OpponentProfile, { totals, ratings }: HeadToHead, locale: Locale = 'en') {
  const { appearances, goals, assists, contributions, per90 } = totals;
  return {
    kind: 'Head-to-head' as const,
    context: contextLabel(profile.type, { kind: 'all' }, locale),
    criteria: locale === 'es' ? 'Todas las competiciones' : 'Career · All competitions',
    opponent: locale === 'es' ? `vs. ${teamEs(profile.name)}` : `vs ${profile.name}`,
    crest: getTeamCrest(profile.name),
    appearances, goals, assists, contributions, per90,
    average: ratings.average, rated: ratings.count,
  };
}

const clasicoScopes = {
  All: 'Todas las competiciones', 'La Liga': 'La Liga', Finals: 'Finales',
} satisfies Record<ClasicoFilter, string>;

export function clasicoCard(filter: ClasicoFilter, { totals, ratings }: ReturnType<typeof recordSummary>, locale: Locale = 'en') {
  const es = locale === 'es';
  const scope = es ? clasicoScopes[filter] : filter === 'All' ? 'All competitions' : filter;
  return {
    kind: 'El Clásico' as const,
    context: 'Barcelona',
    criteria: totals.minutes === null ? scope : `${scope} · ${totals.minutes} ${es ? 'minutos' : 'minutes'}`,
    opponent: es ? 'vs. Real Madrid' : 'vs Real Madrid',
    crest: getTeamCrest('Real Madrid'),
    ...totals,
    average: ratings.average,
    rated: ratings.count,
  };
}

export type BigGameCard = Omit<NonNullable<ReturnType<typeof buildBigGameCard>>, 'kind'> & {
  kind: 'Big games' | 'Head-to-head' | 'Finals' | 'Knockouts' | 'Competition' | 'El Clásico';
};

export const cardKindEs = {
  'Big games': 'Grandes partidos',
  'Head-to-head': 'Enfrentamientos',
  'El Clásico': 'El Clásico',
  Finals: 'Finales',
  Knockouts: 'Eliminatorias',
  Competition: 'Competición',
} satisfies Record<BigGameCard['kind'], string>;
