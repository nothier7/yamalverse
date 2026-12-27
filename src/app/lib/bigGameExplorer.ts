import { bigGamesPath, type BigGameEntry } from './bigGames.ts';
import { bigGameReport } from './bigGameReport.ts';
import { bigGameSeasonQuery, bigGameSeasons } from './bigGameSeasons.ts';
import type { BigGameQuery } from './bigGameSocial.ts';
import type { SiteLanguage } from './siteLanguages.ts';

// Keep the full comparison pool, but never send the whole performance log to the browser.
export function bigGameSnapshot(entries: readonly BigGameEntry[]): BigGameEntry[] {
  return entries.map(({ match, knockout, rank }) => {
    const { id, date, team, type, opponent, competition, round, season, year, result_score,
      minutes, goals, assists, rating, take_ons_successful, key_passes, big_chances_created,
      fouls_drawn, duels_won, duels_attempted } = match;
    return { knockout, rank, match: {
      id, date, team, type, opponent, competition, round, season, year, result_score,
      minutes, goals, assists, rating, take_ons_successful, key_passes, big_chances_created,
      fouls_drawn, duels_won, duels_attempted,
    } };
  });
}

export function bigGameExplorer(entries: readonly BigGameEntry[], params: URLSearchParams, locale: SiteLanguage) {
  const report = bigGameReport(entries, params, locale);
  return { ...report, comparison: bigGameSeasons(entries, report, params, locale) };
}

// Next's server searchParams turns repeated keys into arrays, ignored by bigGameSeasonQuery.
export function bigGameSearch(search: string) {
  const params = new URLSearchParams(search);
  for (const key of new Set(params.keys())) {
    if (params.getAll(key).length > 1) params.delete(key);
  }
  return params;
}

export function bigGameFormHref(data: FormData, locale: SiteLanguage) {
  const fields: BigGameQuery = {};
  for (const [key, value] of data) {
    if (typeof value !== 'string' || !value.trim()) continue;
    if ((key === 'view' && value === 'all') || (key === 'top' && value === '10')) continue;
    fields[key] = value.trim();
  }
  const query = bigGameSeasonQuery(fields);
  return bigGamesPath(locale) + (query ? '?' + query : '');
}
