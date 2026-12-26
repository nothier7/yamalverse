import { competitionName } from '../lib/footballNames.ts';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages.ts';
import type { ReportFilters } from '../lib/reportScope';
import type { Efficiency, ShootingReport } from '../lib/shooting';

export const labels = {
  en: { all: 'All teams', Club: 'Barcelona', International: 'Spain', competition: 'All competitions',
    conversion: 'Conversion', accuracy: 'Shot accuracy', shots: 'Shots', goals: 'Goals', target: 'On target',
    nonPenalty: 'Non-penalty goals', games: 'games', game: 'game', trend: 'Rolling 10 games', both: 'Barcelona & Spain' },
  es: { all: 'Todos', Club: 'Barcelona', International: 'España', competition: 'Todas las competiciones',
    conversion: 'Conversión', accuracy: 'Precisión', shots: 'Remates', goals: 'Goles', target: 'A puerta',
    nonPenalty: 'Goles sin penalti', games: 'partidos', game: 'partido', trend: 'Tramos de 10 partidos', both: 'Barcelona y España' },
  fr: { all: 'Tous', Club: 'Barcelone', International: 'Espagne', competition: 'Toutes les compétitions',
    conversion: 'Conversion', accuracy: 'Précision des tirs', shots: 'Tirs', goals: 'Buts', target: 'Cadrés',
    nonPenalty: 'Buts hors penalty', games: 'matchs', game: 'match', trend: 'Sur 10 matchs glissants', both: 'Barcelone et l’Espagne' },
  pt: { all: 'Todos', Club: 'Barcelona', International: 'Espanha', competition: 'Todas as competições',
    conversion: 'Conversão', accuracy: 'Precisão dos chutes', shots: 'Finalizações', goals: 'Gols', target: 'No alvo',
    nonPenalty: 'Gols sem pênalti', games: 'jogos', game: 'jogo', trend: 'A cada 10 jogos consecutivos', both: 'Barcelona e Espanha' },
  ca: { all: 'Tots', Club: 'Barcelona', International: 'Espanya', competition: 'Totes les competicions',
    conversion: 'Conversió', accuracy: 'Precisió dels xuts', shots: 'Xuts', goals: 'Gols', target: 'A porteria',
    nonPenalty: 'Gols sense penal', games: 'partits', game: 'partit', trend: 'Trams de 10 partits', both: 'Barcelona i Espanya' },
};

export function shotLine(locale: SiteLanguage, stat: Efficiency, { made, shots }: { made: number; shots: number }) {
  const names = labels[locale];
  return (stat === 'conversion' ? names.goals : names.target) + ': ' + made + ' · ' + names.shots + ': ' + shots;
}

export function context({ filters }: { filters: ReportFilters }, locale: SiteLanguage) {
  const { scope, competition, period } = filters;
  const team = scope === 'all' ? labels[locale].both : labels[locale][scope];
  return [team, period?.split(':')[1], competition ? competitionName(competition, locale) : labels[locale].competition].filter(Boolean).join(' · ');
}

export function percent(rate: number | null, locale: SiteLanguage) {
  return rate === null ? '–' : rate.toLocaleString(languageTag[locale], { maximumFractionDigits: 1 }) + '%';
}

export function decimal(value: number, locale: SiteLanguage, signed = false) {
  return value.toLocaleString(languageTag[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: signed ? 'exceptZero' : 'auto' });
}

export function caption(report: ShootingReport, locale: SiteLanguage) {
  const { summary, filters: { stat } } = report;
  const names = labels[locale];
  const line = summary[stat];
  return ['Lamine Yamal', context(report, locale), names[stat] + ': ' + percent(line.rate, locale),
    line.games + '/' + summary.games + ' ' + (summary.games === 1 ? names.game : names.games),
    line.games ? shotLine(locale, stat, line) : null,
  ].filter(Boolean).join(' · ');
}
