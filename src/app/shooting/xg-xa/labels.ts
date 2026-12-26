import { metricName, type ExpectedReport, type Metric } from '../../lib/expectedReport.ts';
import type { SiteLanguage } from '../../lib/siteLanguages.ts';
import { context, decimal, labels } from '../labels.ts';

export const text = {
  en: {
    title: 'Expected goals & assists', assists: 'Assists', difference: 'Difference', running: 'Cumulative totals',
    period: 'Season / year', coverage: 'Data coverage', match: 'Match', recent: 'Latest matches with data',
    intro: 'Compare Lamine Yamal’s goals and assists with xG, non-penalty xG and xA by season, team and competition.',
    note: 'Both lines use the same matches. Games without a FotMob estimate are excluded, not counted as zero. Assists follow Opta’s definition.',
    guide: 'Select a match on the chart to see the running totals.', unavailable: 'No comparable data for this selection.',
    xg: 'xG estimates how many goals the shots were worth, including penalties.',
    npxg: 'This comparison excludes penalties from both goals and xG.',
    xa: 'xA estimates how likely completed passes were to become assists. The difference also depends on teammates’ finishing.',
  },
  es: {
    title: 'Goles y asistencias esperados', assists: 'Asistencias', difference: 'Diferencia', running: 'Totales acumulados',
    period: 'Temporada / año', coverage: 'Cobertura de datos', match: 'Partido', recent: 'Últimos partidos con datos',
    intro: 'Compara los goles y asistencias de Lamine Yamal con sus xG, xG sin penaltis y xA por temporada, equipo y competición.',
    note: 'Ambas líneas usan los mismos partidos. Los que no tienen estimación de FotMob se excluyen, no se cuentan como cero. Las asistencias siguen el criterio de Opta.',
    guide: 'Elige un partido en el gráfico para ver los totales acumulados.', unavailable: 'No hay datos comparables para esta selección.',
    xg: 'Los xG estiman cuántos goles cabía esperar de los remates, incluidos los penaltis.',
    npxg: 'Esta comparación excluye los penaltis tanto de los goles como de los xG.',
    xa: 'Las xA estiman la probabilidad de que los pases completados acaben en asistencia. La diferencia también depende del acierto de los compañeros.',
  },
  fr: {
    title: 'Buts et passes décisives attendus', assists: 'Passes décisives', difference: 'Écart', running: 'Totaux cumulés',
    period: 'Saison / année', coverage: 'Couverture des données', match: 'Match', recent: 'Derniers matchs documentés',
    intro: 'Comparez les buts et passes décisives de Lamine Yamal à ses xG, xG hors penalty et xA par saison, équipe et compétition.',
    note: 'Les deux courbes portent sur les mêmes matchs. Sans estimation FotMob, le match est exclu et ne compte pas pour zéro. Les passes décisives suivent la définition d’Opta.',
    guide: 'Sélectionnez un match sur le graphique pour voir les cumuls.', unavailable: 'Aucune donnée comparable pour cette sélection.',
    xg: 'Les xG estiment le nombre de buts attendus au vu des tirs, penalties compris.',
    npxg: 'Les penalties sont exclus des buts et des xG.',
    xa: 'Les xA estiment la probabilité qu’une passe réussie devienne décisive. L’écart dépend aussi de la finition des coéquipiers.',
  },
  pt: {
    title: 'Gols e assistências esperados', assists: 'Assistências', difference: 'Diferença', running: 'Totais acumulados',
    period: 'Temporada / ano', coverage: 'Cobertura dos dados', match: 'Jogo', recent: 'Últimos jogos com dados',
    intro: 'Compare os gols e as assistências de Lamine Yamal com xG, xG sem pênaltis e xA por temporada, equipe e competição.',
    note: 'As duas linhas usam os mesmos jogos. Partidas sem estimativa do FotMob ficam de fora e não contam como zero. As assistências seguem o critério da Opta.',
    guide: 'Selecione um jogo no gráfico para ver os totais acumulados.', unavailable: 'Não há dados comparáveis para esta seleção.',
    xg: 'O xG estima quantos gols eram esperados pelas finalizações, incluindo os pênaltis.',
    npxg: 'A comparação exclui os pênaltis tanto dos gols quanto do xG.',
    xa: 'O xA estima a chance de passes certos virarem assistências. A diferença também depende da finalização dos companheiros.',
  },
  ca: {
    title: 'Gols i assistències esperats', assists: 'Assistències', difference: 'Diferència', running: 'Totals acumulats',
    period: 'Temporada / any', coverage: 'Cobertura de dades', match: 'Partit', recent: 'Últims partits amb dades',
    intro: 'Compara els gols i les assistències de Lamine Yamal amb els xG, els xG sense penals i les xA per temporada, equip i competició.',
    note: 'Les dues línies inclouen els mateixos partits. Si no hi ha estimació de FotMob, el partit queda exclòs i no compta com a zero. Les assistències segueixen el criteri d’Opta.',
    guide: 'Tria un partit al gràfic per veure els totals acumulats.', unavailable: 'No hi ha dades comparables per a aquesta selecció.',
    xg: 'Els xG estimen quants gols es podien esperar dels xuts, inclosos els penals.',
    npxg: 'La comparació exclou els penals tant dels gols com dels xG.',
    xa: 'Les xA estimen la probabilitat que les passades completades acabin en assistència. La diferència també depèn de l’encert dels companys.',
  },
};

export function observedName(stat: Metric, locale: SiteLanguage) {
  return stat === 'xa' ? text[locale].assists : stat === 'npxg' ? labels[locale].nonPenalty : labels[locale].goals;
}

export function sampleSize(report: ExpectedReport, locale: SiteLanguage) {
  return report.points.length + '/' + report.games + ' ' + (report.games === 1 ? labels[locale].game : labels[locale].games);
}

export function caption(report: ExpectedReport, locale: SiteLanguage) {
  const { filters: { stat }, totals } = report;
  const comparison = totals ? observedName(stat, locale) + ': ' + totals.count + ' · ' + metricName[stat] + ': ' + decimal(totals.sum, locale)
    : text[locale].unavailable;
  return ['Lamine Yamal', context(report, locale), comparison, sampleSize(report, locale), 'FotMob'].join(' · ');
}
