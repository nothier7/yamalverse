import { competitionName, teamName } from '../lib/footballNames.ts';
import type { SiteLanguage } from '../lib/siteLanguages.ts';
import type { SpeedReport, SpeedMetric } from '../lib/speed.ts';
import { gameDate } from '../localizedGames/matchText.ts';

const labels = {
  en: {
    page: 'Lamine Yamal’s top speed', speed: 'Top speed', distance: 'Distance', sprints: 'Sprints',
    all: 'All UEFA matches', competition: 'Competition', metric: 'Metric', matches: 'Matches', perGame: 'Per match',
    peak: 'Highest recorded', years: 'By year', seasons: 'By season', period: 'Period', history: 'Match rankings',
    match: 'Match', source: 'Source', more: 'All matches', units: 'Distance by intensity', walk: 'Walking',
    jog: 'Jogging', low: 'Low intensity', high: 'High intensity', sprint: 'Sprinting', standing: 'Standing',
    about: 'What do the numbers cover?', note: 'Only matches with published tracking data are included. UEFA and FIFA define sprints differently. Each view uses one provider’s match reports, including substitute appearances and extra time.',
    read: 'Match report', noData: 'No tracking data available.', trend: 'Match by match', chosen: 'Selected match',
    compare: 'Compare top speed, distance covered and sprints by match and season.',
  },
  es: {
    page: 'Velocidad máxima de Lamine Yamal', speed: 'Velocidad máxima', distance: 'Distancia', sprints: 'Esprints',
    all: 'Todos los partidos UEFA', competition: 'Competición', metric: 'Estadística', matches: 'Partidos', perGame: 'Por partido',
    peak: 'Máximo registrado', years: 'Por año', seasons: 'Por temporada', period: 'Periodo', history: 'Clasificación por partido',
    match: 'Partido', source: 'Fuente', more: 'Todos los partidos', units: 'Distancia por intensidad', walk: 'Caminando',
    jog: 'Al trote', low: 'Intensidad baja', high: 'Intensidad alta', sprint: 'Esprint', standing: 'En parado',
    about: '¿Qué incluyen los datos?', note: 'Solo se incluyen partidos con datos físicos publicados. La UEFA y la FIFA definen los esprints de forma distinta. Cada vista utiliza informes de un solo proveedor, incluidas las suplencias y las prórrogas.',
    read: 'Ficha del partido', noData: 'No hay datos físicos disponibles.', trend: 'Partido a partido', chosen: 'Partido seleccionado',
    compare: 'Compara la velocidad máxima, la distancia recorrida y los esprints por partido y temporada.',
  },
  fr: {
    page: 'Vitesse maximale de Lamine Yamal', speed: 'Vitesse max.', distance: 'Distance', sprints: 'Sprints',
    all: 'Tous les matchs UEFA', competition: 'Compétition', metric: 'Statistique', matches: 'Matchs', perGame: 'Par match',
    peak: 'Record mesuré', years: 'Par année', seasons: 'Par saison', period: 'Période', history: 'Classement par match',
    match: 'Match', source: 'Source', more: 'Tous les matchs', units: 'Distance par intensité', walk: 'Marche',
    jog: 'Footing', low: 'Faible intensité', high: 'Haute intensité', sprint: 'Sprint', standing: 'À l’arrêt',
    about: 'Que couvrent ces chiffres ?', note: 'Seuls les matchs disposant de données physiques publiées sont inclus. L’UEFA et la FIFA définissent les sprints différemment. Chaque vue utilise les rapports d’un seul organisme, entrées en jeu et prolongations comprises.',
    read: 'Fiche du match', noData: 'Aucune donnée physique disponible.', trend: 'Match par match', chosen: 'Match sélectionné',
    compare: 'Comparez la vitesse de pointe, la distance parcourue et les sprints par match et par saison.',
  },
  pt: {
    page: 'Velocidade máxima de Lamine Yamal', speed: 'Velocidade máxima', distance: 'Distância', sprints: 'Sprints',
    all: 'Todos os jogos da UEFA', competition: 'Competição', metric: 'Estatística', matches: 'Jogos', perGame: 'Por jogo',
    peak: 'Máximo registrado', years: 'Por ano', seasons: 'Por temporada', period: 'Período', history: 'Ranking por jogo',
    match: 'Jogo', source: 'Fonte', more: 'Todos os jogos', units: 'Distância por intensidade', walk: 'Caminhada',
    jog: 'Trote', low: 'Baixa intensidade', high: 'Alta intensidade', sprint: 'Sprint', standing: 'Parado',
    about: 'O que os números incluem?', note: 'Apenas jogos com dados físicos publicados. A UEFA e a FIFA definem os sprints de maneiras diferentes. Cada visualização usa relatórios de uma só fonte, incluindo entradas como reserva e prorrogações.',
    read: 'Ficha do jogo', noData: 'Dados físicos indisponíveis.', trend: 'Jogo a jogo', chosen: 'Jogo selecionado',
    compare: 'Compare a velocidade máxima, a distância percorrida e os sprints por jogo e temporada.',
  },
  ca: {
    page: 'Velocitat màxima de Lamine Yamal', speed: 'Velocitat màxima', distance: 'Distància', sprints: 'Esprints',
    all: 'Tots els partits UEFA', competition: 'Competició', metric: 'Estadística', matches: 'Partits', perGame: 'Per partit',
    peak: 'Màxim registrat', years: 'Per any', seasons: 'Per temporada', period: 'Període', history: 'Classificació per partit',
    match: 'Partit', source: 'Font', more: 'Tots els partits', units: 'Distància per intensitat', walk: 'Caminant',
    jog: 'Trotant', low: 'Intensitat baixa', high: 'Intensitat alta', sprint: 'Esprint', standing: 'Aturat',
    about: 'Què inclouen les dades?', note: 'Només s’inclouen partits amb dades físiques publicades. La UEFA i la FIFA defineixen els esprints de manera diferent. Cada vista utilitza informes d’una sola font, incloses les entrades com a suplent i les pròrrogues.',
    read: 'Fitxa del partit', noData: 'No hi ha dades físiques disponibles.', trend: 'Partit a partit', chosen: 'Partit seleccionat',
    compare: 'Compara la velocitat màxima, la distància recorreguda i els esprints per partit i temporada.',
  },
};
export default labels;

export function format(value: number, locale: SiteLanguage, decimals = 1) {
  return value.toFixed(decimals).replace('.', locale === 'en' ? '.' : ',');
}

export function measure(value: number, metric: SpeedMetric, locale: SiteLanguage) {
  if (metric === 'sprints') return String(value);
  return format(value, locale, metric === 'distance' ? 2 : 1) + (metric === 'speed' ? ' km/h' : ' km');
}

export function context(report: SpeedReport, locale: SiteLanguage) {
  const { filters, games } = report;
  const title = filters.competition || filters.source === 'fifa' ? competitionName(games[0].competition, locale) : labels[locale].all;
  return [title, filters.period?.replace('-', '/')].filter(Boolean).join(' · ');
}

export function caption(report: SpeedReport, locale: SiteLanguage) {
  const { peak } = report;
  const t = labels[locale];
  return t.page + ': ' + measure(peak.speed, 'speed', locale) + ' vs ' + teamName(peak.opponent, locale) +
    ' (' + gameDate(peak.date, locale, true) + ', ' + peak.source.toUpperCase() + '). ' + t.compare;
}
