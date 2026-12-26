import { teamName } from '../lib/footballNames.ts';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { PassingReport } from '../lib/passing';
import { context, decimal, percent } from '../shooting/labels.ts';

export const labels = {
  en: {
    title: 'Lamine Yamal Passing Stats: Accuracy, Progressive Passes & Carries',
    description: 'Explore Lamine Yamal’s passing accuracy, progressive passes and carries for Barcelona and Spain by season, competition and match.',
    pageTitle: 'Lamine Yamal passing & ball progression',
    passes: 'Progressive passes', carries: 'Progressive carries', completion: 'Pass accuracy',
    volume: 'Completed / 90', game: 'game', games: 'games', archive: 'Match archive', pitchapi: 'PitchAPI',
    heading: 'Passing & ball progression', recent: 'Latest covered games', seasons: 'By season and year · per 90',
    coverage: 'Passing coverage', period: 'Pass accuracy by period', definition: 'Completed passes divided by attempts.',
    best: 'Most progressive passes', totals: 'Match totals', pass: 'pass', passCount: 'passes', carry: 'carry', carryCount: 'carries',
    empty: 'No data for this selection.', unavailable: 'Passing data is unavailable.',
    note: 'and the match archive use different definitions. Switch sources to compare progressive passes and carries without combining them. Pass accuracy uses all games with recorded passing totals.',
    playmaking: 'Playmaking', shooting: 'Shooting', sources: 'Sources and coverage',
    source: 'Progression source', byMatch: 'Match totals. Select an opponent to open the match.',
    byPeriod: 'Only games with both counts. Select a period to see individual games.',
    noCounts: 'No games have both counts for this source and selection.',
    noProgression: 'No progression data for this selection.', completed: 'Completed passes',
  },
  es: {
    title: 'Lamine Yamal: pases, precisión y progresión del balón',
    description: 'Compara la precisión de pase, los pases progresivos y las conducciones de Lamine Yamal por temporada, competición y partido con el Barcelona y España.',
    pageTitle: 'Lamine Yamal: pases y progresión del balón',
    passes: 'Pases progresivos', carries: 'Conducciones progresivas', completion: 'Precisión de pase',
    volume: 'Completados / 90', game: 'partido', games: 'partidos', archive: 'Archivo', pitchapi: 'PitchAPI',
    heading: 'Pases y progresión', recent: 'Últimos partidos con datos', seasons: 'Por temporada y año · por 90',
    coverage: 'Pases con datos', period: 'Precisión por período', definition: 'Pases completados entre pases intentados.',
    best: 'Más pases progresivos', totals: 'Totales por partido', pass: 'pase', passCount: 'pases', carry: 'conducción', carryCount: 'conducciones',
    empty: 'Sin datos para esta selección.', unavailable: 'No hay datos de pases disponibles.',
    note: 'y el archivo usan criterios distintos. Cambia la fuente para comparar pases y conducciones sin mezclar datos. La precisión usa todos los partidos con pases registrados.',
    playmaking: 'Creación de juego', shooting: 'Remates', sources: 'Fuentes y cobertura',
    source: 'Fuente de progresión', byMatch: 'Totales por partido. Elige un rival para ver la ficha.',
    byPeriod: 'Solo partidos con ambos datos. Elige un período para ver los partidos.',
    noCounts: 'No hay partidos con ambos datos para esta fuente y selección.',
    noProgression: 'No hay datos de progresión para esta selección.', completed: 'Pases completados',
  },
  fr: {
    title: 'Lamine Yamal : précision des passes et progression du ballon',
    description: 'Comparez la précision des passes, les passes progressives et les courses balle au pied de Lamine Yamal avec Barcelone et l’Espagne par saison, compétition et match.',
    pageTitle: 'Lamine Yamal : passes et progression du ballon',
    passes: 'Passes progressives', carries: 'Courses progressives', completion: 'Précision des passes',
    volume: 'Passes réussies / 90', game: 'match', games: 'matchs', archive: 'Archives', pitchapi: 'PitchAPI',
    heading: 'Passes et progression', recent: 'Derniers matchs avec données', seasons: 'Par saison et par an · par 90 min',
    coverage: 'Matchs avec données de passes', period: 'Précision par période', definition: 'Passes réussies divisées par les passes tentées.',
    best: 'Le plus de passes progressives', totals: 'Totaux par match', pass: 'passe', passCount: 'passes', carry: 'course', carryCount: 'courses',
    empty: 'Aucune donnée pour cette sélection.', unavailable: 'Les données de passes ne sont pas disponibles.',
    note: 'et les archives utilisent des critères différents. Changez de source pour comparer les passes et les courses progressives balle au pied sans mélanger les données. La précision tient compte de tous les matchs où les passes sont renseignées.',
    playmaking: 'Création de jeu', shooting: 'Tirs', sources: 'Sources et couverture',
    source: 'Source des données de progression', byMatch: 'Totaux par match. Sélectionnez un adversaire pour ouvrir la fiche du match.',
    byPeriod: 'Seuls les matchs avec les deux données sont inclus. Sélectionnez une période pour voir les matchs.',
    noCounts: 'Aucun match ne présente les deux données pour cette source et cette sélection.',
    noProgression: 'Aucune donnée de progression pour cette sélection.', completed: 'Passes réussies',
  },
  pt: {
    title: 'Lamine Yamal: precisão dos passes e progressão da bola',
    description: 'Compare a precisão dos passes, os passes progressivos e as conduções de Lamine Yamal pelo Barcelona e pela Espanha por temporada, competição e jogo.',
    pageTitle: 'Lamine Yamal: passes e progressão da bola',
    passes: 'Passes progressivos', carries: 'Conduções progressivas', completion: 'Precisão dos passes',
    volume: 'Passes certos / 90', game: 'jogo', games: 'jogos', archive: 'Arquivo', pitchapi: 'PitchAPI',
    heading: 'Passes e progressão', recent: 'Últimos jogos com dados', seasons: 'Por temporada e ano · por 90 min',
    coverage: 'Jogos com dados de passes', period: 'Precisão dos passes por período', definition: 'Passes certos divididos pelos passes tentados.',
    best: 'Mais passes progressivos', totals: 'Totais por jogo', pass: 'passe', passCount: 'passes', carry: 'condução', carryCount: 'conduções',
    empty: 'Não há dados para esta seleção.', unavailable: 'Os dados de passes não estão disponíveis.',
    note: 'e o arquivo usam critérios diferentes. Alterne entre as fontes para comparar passes e conduções progressivas sem misturar os dados. A precisão considera todos os jogos com passes registrados.',
    playmaking: 'Criação de jogadas', shooting: 'Finalizações', sources: 'Fontes e cobertura',
    source: 'Fonte dos dados de progressão', byMatch: 'Totais por jogo. Selecione um adversário para abrir a ficha do jogo.',
    byPeriod: 'Apenas jogos com os dois dados. Selecione um período para ver os jogos.',
    noCounts: 'Nenhum jogo tem os dois dados para esta fonte e seleção.',
    noProgression: 'Não há dados de progressão para esta seleção.', completed: 'Passes certos',
  },
  ca: {
    title: 'Lamine Yamal: precisió de les passades i progressió de la pilota',
    description: 'Compara la precisió de les passades, les passades progressives i les conduccions de Lamine Yamal amb el Barcelona i Espanya per temporada, competició i partit.',
    pageTitle: 'Lamine Yamal: passades i progressió de la pilota',
    passes: 'Passades progressives', carries: 'Conduccions progressives', completion: 'Precisió de les passades',
    volume: 'Passades bones / 90', game: 'partit', games: 'partits', archive: 'Arxiu', pitchapi: 'PitchAPI',
    heading: 'Passades i progressió', recent: 'Últims partits amb dades', seasons: 'Per temporada i any · per 90 min',
    coverage: 'Partits amb dades de passades', period: 'Precisió per període', definition: 'Passades completades dividides per les intentades.',
    best: 'Més passades progressives', totals: 'Totals per partit', pass: 'passada', passCount: 'passades', carry: 'conducció', carryCount: 'conduccions',
    empty: 'No hi ha dades per a aquesta selecció.', unavailable: 'No hi ha dades de passades disponibles.',
    note: 'i l’arxiu fan servir criteris diferents. Canvia de font per comparar passades i conduccions progressives sense barrejar les dades. La precisió inclou tots els partits amb passades registrades.',
    playmaking: 'Creació de joc', shooting: 'Xuts', sources: 'Fonts i cobertura',
    source: 'Font de les dades de progressió', byMatch: 'Totals per partit. Tria un rival per obrir la fitxa del partit.',
    byPeriod: 'Només partits amb totes dues dades. Tria un període per veure els partits.',
    noCounts: 'Cap partit té totes dues dades per a aquesta font i selecció.',
    noProgression: 'No hi ha dades de progressió per a aquesta selecció.', completed: 'Passades completades',
  },
} satisfies Record<SiteLanguage, Record<string, string>>;

export function rate(value: number | undefined | null, locale: SiteLanguage) {
  return value == null ? '–' : decimal(value, locale);
}

export function caption(report: PassingReport, locale: SiteLanguage) {
  const t = labels[locale];
  return ['Lamine Yamal', context(report, locale), t.completion + ': ' + percent(report.completion.accuracy, locale),
    t[report.source] + ' · ' + report.covered + '/' + report.games + ' ' + (report.games === 1 ? t.game : t.games),
    t.passes + ' / 90: ' + rate(report.rates?.passes, locale), t.carries + ' / 90: ' + rate(report.rates?.carries, locale),
  ].join(' · ');
}

export function chart(report: PassingReport, locale: SiteLanguage) {
  const t = labels[locale];
  const byMatch = report.filters.period !== null || report.series.filter(p => p.rates).length <= 1;
  const bars = byMatch ? report.recent.map(({ row, passes, carries }) => ({
    label: teamName(row.opponent, locale),
    detail: row.date, passes, carries, game: row, period: null,
  })) : report.series.flatMap(p => p.rates ? [{
    label: p.label, detail: p.coverage + '/' + p.games, ...p.rates, game: null, period: p,
  }] : []);
  const scale = Math.max(1, ...bars.flatMap(b => [b.passes, b.carries]));
  return { title: byMatch ? t.recent : t.seasons, byMatch, bars, scale };
}
