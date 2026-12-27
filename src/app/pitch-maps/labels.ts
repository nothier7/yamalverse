import { competitionName, teamName } from '../lib/footballNames.ts';
import type { SiteLanguage } from '../lib/siteLanguages.ts';
import { pitchCompetitions, type PitchReport } from '../lib/pitchMaps.ts';
import { gameDate } from '../localizedGames/matchText.ts';

export const labels = {
  en: {
    page: 'Lamine Yamal’s pitch maps', recoveries: 'Ball recoveries', losses: 'Possession lost',
    delivery: 'Completed passes', reception: 'Passes received', attempts: 'Shots',
    central: 'Central channel', wide: 'Wide channels', finalThird: 'Final third', deeper: 'First two thirds',
    all: 'All UEFA matches', competition: 'Competition', seasons: 'All seasons', years: 'All years',
    matches: 'Matches', match: 'Match', allGames: 'All matches', own: 'Own half', opposition: 'Opposition half',
    total: 'Total', mapped: 'On the map', coverage: 'Matches with zones', direction: 'Attacking direction',
    zone: 'Zone', count: 'By match', more: 'Show all', share: 'Share of mapped total',
    noMap: 'UEFA provides totals only for this selection.', noData: 'Pitch maps are unavailable.',
    about: 'How to read the map', note: 'UEFA divides the pitch into 18 zones. Lighter colours mean more actions. Completed passes and shots are grouped by origin, received passes by destination. The breakdown includes mapped actions only. UEFA and FotMob count recoveries differently.',
  },
  es: {
    page: 'Mapas de campo de Lamine Yamal', recoveries: 'Recuperaciones', losses: 'Pérdidas de balón',
    delivery: 'Pases completados', reception: 'Pases recibidos', attempts: 'Tiros',
    central: 'Carril central', wide: 'Bandas', finalThird: 'Último tercio', deeper: 'Dos primeros tercios',
    all: 'Todos los partidos UEFA', competition: 'Competición', seasons: 'Todas las temporadas', years: 'Todos los años',
    matches: 'Partidos', match: 'Partido', allGames: 'Todos los partidos', own: 'Campo propio', opposition: 'Campo rival',
    total: 'Total', mapped: 'En el mapa', coverage: 'Partidos con zonas', direction: 'Sentido del ataque',
    zone: 'Zona', count: 'Por partido', more: 'Ver todos', share: 'Porcentaje del mapa',
    noMap: 'La UEFA solo ofrece totales para esta selección.', noData: 'Mapas no disponibles.',
    about: 'Cómo leer el mapa', note: 'La UEFA divide el campo en 18 zonas. Los tonos claros indican más acciones. Los pases completados y los tiros se agrupan por origen y los pases recibidos por destino. El desglose solo incluye acciones con zona. La UEFA y FotMob definen las recuperaciones de forma distinta.',
  },
  fr: {
    page: 'Cartes du terrain de Lamine Yamal', recoveries: 'Récupérations', losses: 'Ballons perdus',
    delivery: 'Passes réussies', reception: 'Passes reçues', attempts: 'Tirs',
    central: 'Axe', wide: 'Couloirs', finalThird: 'Dernier tiers', deeper: 'Deux premiers tiers',
    all: 'Tous les matchs UEFA', competition: 'Compétition', seasons: 'Toutes les saisons', years: 'Toutes les années',
    matches: 'Matchs', match: 'Match', allGames: 'Tous les matchs', own: 'Camp propre', opposition: 'Camp adverse',
    total: 'Total', mapped: 'Sur la carte', coverage: 'Matchs par zones', direction: 'Sens de l’attaque',
    zone: 'Zone', count: 'Par match', more: 'Tout afficher', share: 'Part du total cartographié',
    noMap: 'L’UEFA ne fournit que les totaux pour cette sélection.', noData: 'Cartes indisponibles.',
    about: 'Comment lire la carte', note: 'L’UEFA divise le terrain en 18 zones. Une couleur claire indique plus d’actions. Les passes réussies et les tirs sont situés au départ, les passes reçues à l’arrivée. La répartition ne couvre que les actions localisées. L’UEFA et FotMob définissent les récupérations différemment.',
  },
  pt: {
    page: 'Mapas de campo de Lamine Yamal', recoveries: 'Recuperações', losses: 'Perdas de bola',
    delivery: 'Passes certos', reception: 'Passes recebidos', attempts: 'Finalizações',
    central: 'Corredor central', wide: 'Laterais', finalThird: 'Terço final', deeper: 'Dois primeiros terços',
    all: 'Todos os jogos da UEFA', competition: 'Competição', seasons: 'Todas as temporadas', years: 'Todos os anos',
    matches: 'Jogos', match: 'Jogo', allGames: 'Todos os jogos', own: 'Campo próprio', opposition: 'Campo adversário',
    total: 'Total', mapped: 'No mapa', coverage: 'Jogos com zonas', direction: 'Sentido do ataque',
    zone: 'Zona', count: 'Por jogo', more: 'Ver todos', share: 'Fração do total mapeado',
    noMap: 'A UEFA fornece apenas totais para esta seleção.', noData: 'Mapas indisponíveis.',
    about: 'Como ler o mapa', note: 'A UEFA divide o campo em 18 zonas. Cores claras indicam mais ações. Os passes certos e as finalizações aparecem na origem e os passes recebidos no destino. A divisão inclui apenas ações com zona. A UEFA e o FotMob usam definições diferentes de recuperação.',
  },
  ca: {
    page: 'Mapes de camp de Lamine Yamal', recoveries: 'Recuperacions', losses: 'Pèrdues de pilota',
    delivery: 'Passades bones', reception: 'Passades rebudes', attempts: 'Xuts',
    central: 'Carril central', wide: 'Bandes', finalThird: 'Últim terç', deeper: 'Dos primers terços',
    all: 'Tots els partits UEFA', competition: 'Competició', seasons: 'Totes les temporades', years: 'Tots els anys',
    matches: 'Partits', match: 'Partit', allGames: 'Tots els partits', own: 'Camp propi', opposition: 'Camp rival',
    total: 'Total', mapped: 'Al mapa', coverage: 'Partits amb zones', direction: 'Sentit de l’atac',
    zone: 'Zona', count: 'Per partit', more: 'Veure’ls tots', share: 'Percentatge del mapa',
    noMap: 'La UEFA només ofereix totals per a aquesta selecció.', noData: 'Mapes no disponibles.',
    about: 'Com es llegeix el mapa', note: 'La UEFA divideix el camp en 18 zones. Els tons clars indiquen més accions. Les passades bones i els xuts es compten a l’origen i les passades rebudes al destí. El repartiment només inclou accions amb zona. La UEFA i FotMob defineixen les recuperacions de manera diferent.',
  },
};

export function context({ match, filters }: PitchReport, lang: SiteLanguage) {
  if (match) return teamName(match.team, lang) + ' ' + match.score.replace('-', '–') + ' ' +
    teamName(match.opponent, lang) + ' · ' + gameDate(match.date, lang, true);
  const name = filters.competition ? competitionName(pitchCompetitions[filters.competition], lang) : labels[lang].all;
  return [name, filters.period?.replace('-', '/')].filter(Boolean).join(' · ');
}

export function caption(report: PitchReport, lang: SiteLanguage) {
  const t = labels[lang];
  const { filters, total, count, covered, map } = report;
  const detail = map ? t.mapped + ': ' + map.mapped + '. ' + t.coverage + ': ' + covered + '/' + count + '.' : t.noMap;
  return 'Lamine Yamal · ' + context(report, lang) + '. ' + t[filters.metric] + ': ' + (total ?? '–') + '. ' + detail;
}
