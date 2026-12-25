import { bigGameParams, bigGamesPath, readBigGameRound } from './bigGames.ts';
import { type BigGameReport, performanceText } from './bigGameReport.ts';
import type { Locale } from './locale.ts';

const keys = ['team', 'period', 'q', 'round', 'top', 'view'];
export type BigGameQuery = Record<string, string | string[] | undefined>;

export function bigGameQuery(query: BigGameQuery) {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = query[key];
    if (typeof value === 'string') params.set(key, value);
  }
  return params.toString();
}

export function readBigGamePreview(params: URLSearchParams) {
  const locale = params.get('locale');
  if (locale !== 'es' && locale !== 'en') return null;
  const filters = new URLSearchParams();
  for (const [key, value] of params) {
    if (params.getAll(key).length !== 1) return null;
    if (key === 'locale') continue;
    if (!keys.includes(key) || !value || value.trim() !== value) return null;
    if (key === 'team' && value !== 'club' && value !== 'international') return null;
    if (key === 'view' && value !== 'ranked' && value !== 'knockout') return null;
    if (key === 'period' && !/^(?:season:\d{4}\/\d{2}|year:\d{4})$/.test(value)) return null;
    if (key === 'q' && value.length > 80) return null;
    if (key === 'round' && !readBigGameRound(value)) return null;
    if (key === 'top' && value !== '15' && value !== '20') return null;
    filters.set(key, value);
  }
  return { locale, filters } as const;
}

export function bigGameSocial(report: BigGameReport, locale: Locale) {
  const { card, filters, selected, other, otherCount } = report;
  if (!card) return null;
  const params = bigGameParams(filters);
  const url = bigGamesPath(locale) + (params.size ? '?' + params : '');
  const es = locale === 'es';
  // A multi-team search contains arbitrary user text. Only draw names from the archive.
  const opponent = card.opponent?.startsWith('vs') ? card.opponent
    : filters.query ? (es ? 'Varios rivales' : 'Multiple opponents') : null;
  const context = [card.context, opponent].filter(Boolean).join(' · ');
  const ga = performanceText('ga', selected.ga.value, locale);
  const rest = performanceText('ga', other.ga.value, locale);
  const summary = [context, card.criteria,
    (es ? 'Partidos: ' : 'Games: ') + card.appearances,
    (es ? 'Goles: ' : 'Goals: ') + (card.goals ?? '–'),
    (es ? 'Asistencias: ' : 'Assists: ') + (card.assists ?? '–'),
    (es ? 'G+A por 90: ' : 'G+A per 90: ') + ga +
      (otherCount ? (es ? ' frente a ' + rest + ' en el resto' : ' vs ' + rest + ' in other matches') : ''),
  ].join(' · ');
  return {
    url, summary, context,
    image: {
      url: '/big-games-preview?locale=' + locale + (params.size ? '&' + params : ''),
      width: 1200, height: 630, type: 'image/png', alt: summary,
    },
  };
}
