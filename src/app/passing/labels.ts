import { teamEs, type Locale } from '../lib/locale';
import type { PassingReport } from '../lib/passing';
import { context, decimal, percent } from '../shooting/labels';

export const labels = {
  en: { passes: 'Progressive passes', carries: 'Progressive carries', completion: 'Pass accuracy',
    volume: 'Completed / 90', games: 'games', archive: 'Match archive', pitchapi: 'PitchAPI',
    heading: 'Passing & ball progression', recent: 'Latest covered games', seasons: 'By season and year · per 90' },
  es: { passes: 'Pases progresivos', carries: 'Conducciones progresivas', completion: 'Precisión de pase',
    volume: 'Completados / 90', games: 'partidos', archive: 'Archivo', pitchapi: 'PitchAPI',
    heading: 'Pases y progresión del balón', recent: 'Últimos partidos con datos', seasons: 'Por temporada y año · por 90' },
};

export function rate(value: number | undefined | null, locale: Locale) {
  return value == null ? '–' : decimal(value, locale);
}

export function caption(report: PassingReport, locale: Locale) {
  const t = labels[locale];
  return ['Lamine Yamal', context(report, locale), t.completion + ': ' + percent(report.completion.accuracy, locale),
    t[report.source] + ' · ' + report.covered + '/' + report.games + ' ' + t.games,
    t.passes + ' / 90: ' + rate(report.rates?.passes, locale), t.carries + ' / 90: ' + rate(report.rates?.carries, locale),
  ].join(' · ');
}

export function chart(report: PassingReport, locale: Locale) {
  const t = labels[locale];
  const byMatch = report.filters.period !== null || report.series.filter(p => p.rates).length <= 1;
  const bars = byMatch ? report.recent.map(({ row, passes, carries }) => ({
    label: locale === 'es' ? teamEs(row.opponent) : row.opponent ?? '–',
    detail: row.date, passes, carries, game: row, period: null,
  })) : report.series.flatMap(p => p.rates ? [{
    label: p.label, detail: p.coverage + '/' + p.games, ...p.rates, game: null, period: p,
  }] : []);
  const scale = Math.max(1, ...bars.flatMap(b => [b.passes, b.carries]));
  return { title: byMatch ? t.recent : t.seasons, byMatch, bars, scale };
}
