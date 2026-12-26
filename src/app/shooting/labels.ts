import { competitionEs, type Locale } from '../lib/locale';
import { competitionLabel } from '../lib/progression';
import type { ReportFilters } from '../lib/reportScope';
import type { Efficiency, ShootingReport } from '../lib/shooting';

export const labels = {
  en: { all: 'All teams', Club: 'Barcelona', International: 'Spain', competition: 'All competitions',
    conversion: 'Conversion', accuracy: 'Shot accuracy', shots: 'Shots', goals: 'Goals', target: 'On target',
    nonPenalty: 'Non-penalty goals', games: 'games', game: 'game', trend: 'Rolling 10 games' },
  es: { all: 'Todos', Club: 'Barcelona', International: 'España', competition: 'Todas las competiciones',
    conversion: 'Conversión', accuracy: 'Precisión', shots: 'Remates', goals: 'Goles', target: 'A puerta',
    nonPenalty: 'Goles sin penalti', games: 'partidos', game: 'partido', trend: 'Tramos de 10 partidos' },
};

export function shotLine(locale: Locale, stat: Efficiency, { made, shots }: { made: number; shots: number }) {
  const names = labels[locale];
  return (stat === 'conversion' ? names.goals : names.target) + ': ' + made + ' · ' + names.shots + ': ' + shots;
}

export function competitionName(name: string, locale: Locale) {
  return locale === 'es' ? competitionEs(name) : competitionLabel(name);
}

export function context({ filters }: { filters: ReportFilters }, locale: Locale) {
  const { scope, competition, period } = filters;
  const team = scope === 'all' ? (locale === 'es' ? 'Barcelona y España' : 'Barcelona & Spain') : labels[locale][scope];
  return [team, period?.split(':')[1], competition ? competitionName(competition, locale) : labels[locale].competition].filter(Boolean).join(' · ');
}

export function percent(rate: number | null, locale: Locale) {
  return rate === null ? '–' : rate.toLocaleString(locale, { maximumFractionDigits: 1 }) + '%';
}

export function decimal(value: number, locale: Locale, signed = false) {
  return value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: signed ? 'exceptZero' : 'auto' });
}

export function caption(report: ShootingReport, locale: Locale) {
  const { summary, filters: { stat } } = report;
  const names = labels[locale];
  const line = summary[stat];
  return ['Lamine Yamal', context(report, locale), names[stat] + ': ' + percent(line.rate, locale),
    line.games + '/' + summary.games + ' ' + (summary.games === 1 ? names.game : names.games),
    line.games ? shotLine(locale, stat, line) : null,
  ].filter(Boolean).join(' · ');
}
