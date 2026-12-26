import { competitionEs, teamEs, type Locale } from '../lib/locale';
import { competitionLabel } from '../lib/progression';
import type { PressureFilters, PressureReport } from '../lib/pressure';

export const text = {
  en: {
    title: 'Lamine Yamal: dribbles & fouls drawn', season: 'Season', year: 'Year', all: 'All competitions',
    allSeasons: 'All seasons', allYears: 'All years', spain: 'Spain', competition: 'Competition',
    dribbles: 'Successful dribbles', fouls: 'Fouls drawn', duels: 'Duels won', opponents: 'Opponents',
    games: 'games', dribbles90: 'Successful dribbles / 90', fouls90: 'Fouls drawn / 90',
    minimum: 'Minimum minutes', none: 'No opponents meet this minimum.', minutes: 'minutes',
  },
  es: {
    title: 'Lamine Yamal: regates y faltas recibidas', season: 'Temporada', year: 'Año', all: 'Todas las competiciones',
    allSeasons: 'Todas las temporadas', allYears: 'Todos los años', spain: 'España', competition: 'Competición',
    dribbles: 'Regates logrados', fouls: 'Faltas recibidas', duels: 'Duelos ganados', opponents: 'Rivales',
    games: 'partidos', dribbles90: 'Regates logrados / 90', fouls90: 'Faltas recibidas / 90',
    minimum: 'Minutos mínimos', none: 'Ningún rival alcanza este mínimo.', minutes: 'minutos',
  },
};

export const teamName = (team: string, locale: Locale) => locale === 'es' ? teamEs(team) : team;
export const games = (count: number, locale: Locale) => count === 1
  ? (locale === 'es' ? 'partido' : 'game') : text[locale].games;
export const competitionName = (name: string, locale: Locale) =>
  name === 'all' ? text[locale].all : locale === 'es' ? competitionEs(name) : competitionLabel(name);

export function context(filters: PressureFilters, locale: Locale) {
  const club = filters.team === 'Club';
  const t = text[locale];
  return [
    club ? 'Barcelona' : t.spain,
    competitionName(filters.competition, locale),
    filters.period?.split(':')[1] ?? (club ? t.allSeasons : t.allYears),
  ].join(' · ');
}

export function format(value: number | null, locale: Locale, digits = 2) {
  return value === null ? '–' : value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function rate(value: number | null, locale: Locale) {
  return value === null ? '–' : format(value, locale, 1) + '%';
}

export function chartSummary({ filters, opponents }: PressureReport, locale: Locale) {
  const point = opponents.find(p => p.slug === filters.opponent) ?? opponents[0];
  const t = text[locale];
  const title = context(filters, locale);
  if (!point) return title + ' · ' + t.none;
  return [title, 'vs ' + teamName(point.name, locale), t.dribbles90 + ': ' + format(point.x, locale),
    t.fouls90 + ': ' + format(point.y, locale), point.minutes + ' min'].join(' · ');
}
