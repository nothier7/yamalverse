import { buildBigGameCard } from './bigGameCard.ts';
import {
  getBigGameSelection, selectBigGames, summarizeBigGameRatings, type BigGameEntry, type BigGameMatch,
} from './bigGames.ts';
import { languageTag, type SiteLanguage } from './siteLanguages.ts';
import { summarizeTeamMatches } from './teamStats.ts';

function per90(matches: readonly BigGameMatch[], field: (match: BigGameMatch) => number | null | undefined) {
  let minutes = 0, total = 0, count = 0;
  for (const match of matches) {
    const value = field(match);
    if (value == null || match.minutes == null || match.minutes <= 0) continue;
    minutes += match.minutes;
    total += value;
    count++;
  }
  return { count, value: minutes ? total * 90 / minutes : null };
}

const contributions = (m: BigGameMatch) => m.goals == null || m.assists == null ? null : m.goals + m.assists;

function duelRate(matches: readonly BigGameMatch[]) {
  let won = 0, attempts = 0, count = 0;
  for (const match of matches) {
    if (match.duels_won == null || match.duels_attempted == null || match.duels_won > match.duels_attempted) continue;
    won += match.duels_won;
    attempts += match.duels_attempted;
    count++;
  }
  return { count, value: attempts ? 100 * won / attempts : null };
}

function performance(matches: readonly BigGameMatch[]) {
  const rating = summarizeBigGameRatings(matches);
  return {
    ga: per90(matches, contributions),
    dribbles: per90(matches, m => m.take_ons_successful),
    keyPasses: per90(matches, m => m.key_passes),
    bigChances: per90(matches, m => m.big_chances_created),
    fouls: per90(matches, m => m.fouls_drawn),
    duels: duelRate(matches),
    rating: { count: rating.count, value: rating.average },
  };
}

export function bigGameReport(entries: readonly BigGameEntry[], params: URLSearchParams, locale: SiteLanguage) {
  const selection = getBigGameSelection(entries, params);
  const { qualifying, pool, filters } = selection;
  const matches = qualifying.map(entry => entry.match);
  const selected = performance(matches);
  const totals = { ...summarizeTeamMatches(matches), per90: selected.ga.value };
  const ratings = summarizeBigGameRatings(matches);
  const card = buildBigGameCard({ matches, totals, ratings, ...filters }, locale);
  const chosen = new Set(qualifying);
  const rest = pool.filter(entry => !chosen.has(entry)).map(entry => entry.match);

  // Rank bands show the full top 20 for context, not overlapping top-N selections.
  const ranked = selectBigGames(pool, filters.view === 'knockout' ? 'knockout' : 'ranked', 20, filters.round);
  const bands = [1, 6, 11, 16].map(start => {
    const games = ranked.filter(({ rank }) => rank && rank.rank >= start && rank.rank < start + 5);
    return { start, ...per90(games.map(entry => entry.match), contributions) };
  });
  return {
    ...selection, totals, ratings, card, bands,
    selected, other: performance(rest), otherCount: rest.length,
  };
}

export type BigGameReport = ReturnType<typeof bigGameReport>;
export type BigGameMetric = keyof BigGameReport['selected'];

export function performanceText(key: BigGameMetric, value: number | null, locale: SiteLanguage) {
  if (value === null) return '–';
  const percent = key === 'duels';
  return value.toLocaleString(languageTag[locale], {
    minimumFractionDigits: percent ? 1 : 2, maximumFractionDigits: percent ? 1 : 2,
  }) + (percent ? '%' : '');
}
