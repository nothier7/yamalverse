import { getTeamCrest } from '../components/teamCrests.ts';
import { rankingTeamKey, summarizeBigGameRatings, type BigGameMatch, type BigGameView, type RankThreshold, type readBigGameRound } from './bigGames.ts';
import type { HeadToHead } from './headToHead';
import type { ClasicoFilter } from './clasico';
import type { recordSummary } from './competitionRecords';
import type { OpponentMatch, OpponentPeriod, OpponentProfile } from './opponents';
import type { MatchScope } from './matchArchive';
import { teamName } from './footballNames.ts';
import { languageTag, type SiteLanguage } from './siteLanguages.ts';
import { roundText, statsText } from './bigGamesText.ts';
import { profileForOpponent } from './opponents.ts';
import type { ProgressionPeriod } from './progression';
import { summarizeTeamMatches } from './teamStats.ts';

export const CARD_HEIGHTS = { Square: 1080, Portrait: 1350, Story: 1920 } as const;
export type CardFormat = keyof typeof CARD_HEIGHTS;

export const CARD_FORMAT_ES: Record<CardFormat, string> = { Square: 'Cuadrado', Portrait: 'Vertical', Story: 'Historia' };

export function cardDecimal(value: number | null, locale: SiteLanguage) {
  return value?.toLocaleString(languageTag[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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

function contextLabel(scope: MatchScope, active: ProgressionPeriod, locale: SiteLanguage = 'en') {
  const club = teamName('Barcelona', locale);
  const spain = teamName('Spain', locale);
  if (active.kind === 'season') return `${club} · ${active.value}`;
  if (active.kind === 'year') return `${spain} · ${active.value}`;
  if (scope === 'all') return statsText[locale].all;
  return scope === 'Club' ? club : spain;
}

function criteriaLabel({ view, cutoff, round }: Selection, locale: SiteLanguage) {
  const stage = round && roundText[locale][round.value];
  if (stage && view !== 'ranked') return stage;
  const ranked = view === 'ranked';
  const knockout = view === 'knockout';
  switch (locale) {
    case 'en':
      if (stage) return `${stage} vs top ${cutoff} opponents`;
      if (ranked) return `Top ${cutoff} opponents`;
      return knockout ? 'Knockout games' : `Knockouts or top ${cutoff} opponents`;
    case 'es':
      if (stage) return `${stage} ante rivales del top ${cutoff}`;
      if (ranked) return `Rivales del top ${cutoff}`;
      return knockout ? 'Eliminatorias' : `Eliminatorias o rivales del top ${cutoff}`;
    case 'fr':
      if (stage) return `${stage} face au top ${cutoff}`;
      if (ranked) return `Adversaires du top ${cutoff}`;
      return knockout ? 'Matchs à élimination directe' : `Élimination directe ou adversaires du top ${cutoff}`;
    case 'pt':
      if (stage) return `${stage} contra o top ${cutoff}`;
      if (ranked) return `Adversários do top ${cutoff}`;
      return knockout ? 'Mata-mata' : `Mata-mata ou adversários do top ${cutoff}`;
    case 'ca':
      if (stage) return `${stage} contra rivals del top ${cutoff}`;
      if (ranked) return `Rivals del top ${cutoff}`;
      return knockout ? 'Eliminatòries' : `Eliminatòries o rivals del top ${cutoff}`;
  }
}

function opponentName({ opponent, type }: BigGameMatch) {
  return opponent && (profileForOpponent(opponent, type)?.name ?? opponent);
}

export function buildBigGameCard(selection: Selection, locale: SiteLanguage = 'en') {
  const text = statsText[locale];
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
    opponent: single ? `${text.vs} ${teamName(name, locale)}`
      : query ? `${text.search}: ${query}` : null,
    crest: single ? getTeamCrest(name) : null,
    appearances, goals, assists, contributions, per90,
    average: ratings.average,
    rated: ratings.count,
  };
}

export function matchupCard(profile: Pick<OpponentProfile, 'name' | 'type'>, { totals, ratings }: Pick<HeadToHead, 'totals' | 'ratings'>,
  locale: SiteLanguage = 'en', period: OpponentPeriod = 'all') {
  const name = teamName(profile.name, locale);
  const scope = period === 'all' ? statsText[locale].all : period.split(':')[1];
  return {
    kind: 'Head-to-head' as const,
    name, scope, team: profile.type === 'Club' ? 'Barcelona' : 'Spain',
    context: contextLabel(profile.type, { kind: 'all' }, locale),
    criteria: period === 'all' && locale === 'en' ? 'Career · All competitions' : scope,
    opponent: `${statsText[locale].vs} ${name}`,
    crest: getTeamCrest(profile.name),
    ...totals,
    average: ratings.average, rated: ratings.count,
  };
}

export function opponentSnapshot({ opponent, matches, locale = 'en', period = 'all' }: {
  opponent: string; matches: readonly OpponentMatch[]; locale?: SiteLanguage; period?: OpponentPeriod;
}) {
  const latest = matches[0];
  if (!latest) return null;
  const type = latest.type ?? (latest.team === 'Spain' ? 'International' : 'Club');
  const name = profileForOpponent(opponent, type)?.name ?? opponent;
  const card = matchupCard({ name, type }, {
    totals: summarizeTeamMatches(matches), ratings: summarizeBigGameRatings(matches),
  }, locale, period);
  return { card: { ...card, crest: card.crest ?? getTeamCrest(latest.opponent) }, record: { through: latest.date } };
}

export function clasicoCard(filter: ClasicoFilter, { totals, ratings }: ReturnType<typeof recordSummary>, locale: SiteLanguage = 'en') {
  const text = statsText[locale];
  const scope: string = filter === 'All' ? text.all : filter === 'Finals' ? cardKinds[locale].Finals : filter;
  return {
    kind: 'El Clásico' as const,
    name: 'Real Madrid', team: 'Barcelona', scope,
    context: teamName('Barcelona', locale),
    criteria: totals.minutes === null ? scope : `${scope} · ${totals.minutes} ${text.minutes.toLowerCase()}`,
    opponent: `${text.vs} Real Madrid`,
    crest: getTeamCrest('Real Madrid'),
    ...totals,
    average: ratings.average,
    rated: ratings.count,
  };
}

export type OpponentCard = ReturnType<typeof matchupCard | typeof clasicoCard>;
export type BigGameCard = OpponentCard | (Omit<NonNullable<ReturnType<typeof buildBigGameCard>>, 'kind'> & {
  kind: 'Big games' | 'Finals' | 'Knockouts' | 'Competition';
});

export const cardKindEs = {
  'Big games': 'Grandes partidos',
  'Head-to-head': 'Enfrentamientos',
  'El Clásico': 'El Clásico',
  Finals: 'Finales',
  Knockouts: 'Eliminatorias',
  Competition: 'Competición',
} satisfies Record<BigGameCard['kind'], string>;

export const cardKinds = {
  en: { 'Big games': 'Big games', 'Head-to-head': 'Head-to-head', 'El Clásico': 'El Clásico',
    Finals: 'Finals', Knockouts: 'Knockouts', Competition: 'Competition' },
  es: cardKindEs,
  fr: { 'Big games': 'Grands matchs', 'Head-to-head': 'Face-à-face', 'El Clásico': 'El Clásico',
    Finals: 'Finales', Knockouts: 'Élimination directe', Competition: 'Compétition' },
  pt: { 'Big games': 'Grandes jogos', 'Head-to-head': 'Confrontos diretos', 'El Clásico': 'El Clásico',
    Finals: 'Finais', Knockouts: 'Mata-mata', Competition: 'Competição' },
  ca: { 'Big games': 'Grans partits', 'Head-to-head': 'Enfrontaments', 'El Clásico': 'El Clàssic',
    Finals: 'Finals', Knockouts: 'Eliminatòries', Competition: 'Competició' },
} satisfies Record<SiteLanguage, Record<BigGameCard['kind'], string>>;

export const cardFormats = {
  en: { Square: 'Square', Portrait: 'Portrait', Story: 'Story' },
  es: CARD_FORMAT_ES,
  fr: { Square: 'Carré', Portrait: 'Portrait', Story: 'Story' },
  pt: { Square: 'Quadrado', Portrait: 'Vertical', Story: 'Story' },
  ca: { Square: 'Quadrat', Portrait: 'Vertical', Story: 'Història' },
} satisfies Record<SiteLanguage, Record<CardFormat, string>>;
