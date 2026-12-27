import { bigGameParams, bigGamesPath, type BigGameEntry } from './bigGames.ts';
import { bigGameReport, type BigGameReport } from './bigGameReport.ts';
import { bigGameQuery, readBigGamePreview, type BigGameQuery } from './bigGameSocial.ts';
import { shareUrl } from './engagement.ts';
import type { SiteLanguage } from './siteLanguages.ts';

const selectionKeys = ['season', 'against', 'sample'];

export function bigGameSeasonQuery(query: BigGameQuery) {
  const params = new URLSearchParams(bigGameQuery(query));
  for (const key of selectionKeys) {
    const value = query[key];
    if (typeof value === 'string') params.set(key, value);
  }
  return params.toString();
}

export function readSeasonPreview(params: URLSearchParams) {
  const plain = new URLSearchParams(params);
  for (const key of selectionKeys) {
    if (params.getAll(key).length !== 1) return null;
    plain.delete(key);
  }
  const season = params.get('season');
  const against = params.get('against');
  const sample = params.get('sample');
  if (!season || !against || !/^\d{4}\/\d{2}$/.test(season) || !/^\d{4}\/\d{2}$/.test(against)
    || season === against || (sample !== 'all' && sample !== 'equal') || plain.get('team') === 'international'
    || plain.get('period')?.startsWith('year:')) return null;
  const parsed = readBigGamePreview(plain);
  if (!parsed) return null;
  const filters = new URLSearchParams(params);
  filters.delete('locale');
  return { locale: parsed.locale, filters };
}

export function bigGameSeasons(entries: readonly BigGameEntry[], report: BigGameReport, params: URLSearchParams, locale: SiteLanguage) {
  const { filters, options: { seasons } } = report;
  if (filters.scope === 'International' || filters.active.kind === 'year' || seasons.length < 2) return null;
  const first = filters.active.kind === 'season' ? filters.active.value : seasons[0];
  const season = seasons.find(s => s === params.get('season')) ?? first;
  const against = seasons.find(s => s === params.get('against') && s !== season)
    ?? seasons[seasons.indexOf(season) + 1] ?? seasons[0];
  const expanded = season === params.get('season') && against === params.get('against');
  const sample = params.get('sample') === 'all' ? 'all' : 'equal';

  // Keep exactly the match log's rank/round/search rules, but compare club seasons independently of its period.
  const club = bigGameParams({ ...filters, scope: 'Club', active: { kind: 'all' } });
  const pool = bigGameReport(entries, club, locale);
  const matches = (name: string) => pool.qualifying.filter(entry => entry.match.season === name)
    .sort((a, b) => a.match.date.localeCompare(b.match.date) || a.match.id - b.match.id);
  const a = matches(season), b = matches(against);
  const count = Math.min(a.length, b.length);
  function side(name: string, games: BigGameEntry[]) {
    const selectedGames = sample === 'equal' ? games.slice(0, count) : games;
    const { totals, selected } = bigGameReport(selectedGames, club, locale);
    const fixtures = selectedGames.map(({ match: { id, opponent, date, rating } }) => ({ id, opponent, date, rating }));
    return { name, available: games.length, totals, selected, fixtures };
  }
  const sides = [side(season, a), side(against, b)] as const;
  const base = bigGameParams(filters);
  const query = new URLSearchParams(base);
  query.set('season', season);
  query.set('against', against);
  query.set('sample', sample);
  const path = bigGamesPath(locale);
  const image = '/big-games/seasons/preview?locale=' + locale + '&' + query;
  const url = shareUrl(path, query) + '#big-game-seasons';
  return {
    sides, comparable: count > 0, seasons, expanded, sample, count, image, url,
    href: path + '?' + query, filters: Array.from(base.entries()),
    criteria: pool.card?.criteria ?? '', opponent: filters.query ? pool.card?.opponent : null,
  };
}

export type BigGameSeasons = NonNullable<ReturnType<typeof bigGameSeasons>>;
