import type { ShotReport } from '../lib/shotMap';
import type { SiteLanguage } from '../lib/siteLanguages';
import { teamName } from '../lib/footballNames';
import { gameDate } from '../localizedGames/matchText';
import { context, labels } from '../shooting/labels';

export const names = {
  en: {
    pitch: 'Shot map', goal: 'Goal placement', left: 'Left foot', right: 'Right foot', head: 'Header',
    all: 'All shots', goalsOnly: 'Goals only', coverage: 'Matches mapped', missing: 'No shot map available.',
    body: 'Finishing by body part', note: 'Totals include only matches with a shot map. The table always uses all mapped attempts in the selected matches. Shot-level xG can differ from published match totals.',
    zones: 'UEFA attacking zones', inspect: 'Select a dot to inspect the shot.', noGoals: 'No goals in this selection.',
  },
  es: {
    pitch: 'Mapa de remates', goal: 'Colocación del disparo', left: 'Izquierda', right: 'Derecha', head: 'Cabeza',
    all: 'Todos los remates', goalsOnly: 'Solo goles', coverage: 'Partidos con mapa', missing: 'No hay mapa de remates disponible.',
    body: 'Definición por parte del cuerpo', note: 'Solo se cuentan partidos con mapa. La tabla incluye todos los remates registrados en los partidos seleccionados. El xG por remate puede diferir del total publicado.',
    zones: 'Zonas de ataque de la UEFA', inspect: 'Toca un punto para ver el remate.', noGoals: 'No hay goles en esta selección.',
  },
  fr: {
    pitch: 'Carte des tirs', goal: 'Placement des tirs', left: 'Pied gauche', right: 'Pied droit', head: 'Tête',
    all: 'Tous les tirs', goalsOnly: 'Buts seuls', coverage: 'Matchs avec carte', missing: 'Carte des tirs indisponible.',
    body: 'Finition par partie du corps', note: 'Seuls les matchs avec carte sont comptés. Le tableau inclut tous les tirs répertoriés des matchs sélectionnés. Les xG par tir peuvent différer du total publié.',
    zones: 'Zones offensives UEFA', inspect: 'Sélectionnez un point pour voir le tir.', noGoals: 'Aucun but pour cette sélection.',
  },
  pt: {
    pitch: 'Mapa de chutes', goal: 'Direção dos chutes', left: 'Pé esquerdo', right: 'Pé direito', head: 'Cabeçada',
    all: 'Todos os chutes', goalsOnly: 'Só gols', coverage: 'Jogos com mapa', missing: 'Mapa de chutes indisponível.',
    body: 'Finalização por parte do corpo', note: 'Só entram jogos com mapa. A tabela inclui todos os chutes registrados nos jogos selecionados. O xG por chute pode diferir do total publicado.',
    zones: 'Zonas de ataque da UEFA', inspect: 'Toque em um ponto para ver o chute.', noGoals: 'Nenhum gol nesta seleção.',
  },
  ca: {
    pitch: 'Mapa de xuts', goal: 'Col·locació dels xuts', left: 'Esquerra', right: 'Dreta', head: 'Cap',
    all: 'Tots els xuts', goalsOnly: 'Només gols', coverage: 'Partits amb mapa', missing: 'Mapa de xuts no disponible.',
    body: 'Definició per part del cos', note: 'Només es compten partits amb mapa. La taula inclou tots els xuts registrats dels partits seleccionats. Els xG per xut poden diferir del total publicat.',
    zones: 'Zones ofensives de la UEFA', inspect: 'Toca un punt per veure el xut.', noGoals: 'No hi ha gols en aquesta selecció.',
  },
};

export function scope(report: ShotReport, locale: SiteLanguage) {
  const g = report.fixture;
  return g && g.opponent ? teamName(g.opponent, locale) + ' · ' + gameDate(g.date, locale, true) : context(report, locale);
}

export function description(report: ShotReport, locale: SiteLanguage) {
  const t = names[locale];
  const l = labels[locale];
  const { filters, summary, covered, count } = report;
  return ['Lamine Yamal', t[filters.view], scope(report, locale), filters.part === 'all' ? '' : t[filters.part],
    filters.goalsOnly ? t.goalsOnly : '', covered ? l.shots + ': ' + summary.attempts + ' · ' + l.target + ': ' +
    summary.target + ' · ' + l.goals + ': ' + summary.goals : t.missing, t.coverage + ': ' + covered + '/' + count].filter(Boolean).join(' · ');
}
