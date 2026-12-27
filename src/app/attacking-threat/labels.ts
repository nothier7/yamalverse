import type { Metric, ThreatGame, ThreatReport } from '../lib/attackingThreat';
import type { SiteLanguage } from '../lib/siteLanguages';
import { teamName } from '../lib/footballNames.ts';

export const labels = {
  en: {
    title: 'Attacking threat', all: 'All teams', period: 'All seasons', years: 'All years',
    box: 'Touches in the box', third: 'Passes into the final third', shots: 'Shots',
    key: 'Key passes', chances: 'Big chances created', dispossessed: 'Dispossessed',
    previous: 'Previous', recent: 'Latest', matches: 'Matches', games: 'games', metric: 'Statistic',
    coverage: 'Coverage', total: 'Total', archive: 'Match log', source: 'Sources',
    compare: 'Change requires two complete groups of equal size. A dash means a missing report, not zero.',
    note: 'FotMob reports touches in the opposition box, passes into the final third and dispossessions. Where FotMob omits final-third passes, we use verified 365Scores counts. Numbers in parentheses count matches by source. Shots, key passes and big chances created come from the Yamalverse match log.',
    empty: 'Match data unavailable.', inspect: 'Inspect a match', window: 'Matches per group',
  },
  es: {
    title: 'Amenaza ofensiva', all: 'Ambos equipos', period: 'Todas las temporadas', years: 'Todos los años',
    box: 'Toques en el área', third: 'Pases al último tercio', shots: 'Tiros',
    key: 'Pases clave', chances: 'Grandes ocasiones creadas', dispossessed: 'Balones robados al jugador',
    previous: 'Anteriores', recent: 'Últimos', matches: 'Partidos', games: 'partidos', metric: 'Estadística',
    coverage: 'Cobertura', total: 'Total', archive: 'Registro de partidos', source: 'Fuentes',
    compare: 'La variación requiere dos grupos completos del mismo tamaño. Un guion indica que falta el dato, no un cero.',
    note: 'Los toques en el área rival, los pases al último tercio y los balones que le robaron provienen de FotMob. Si faltan los pases al último tercio, usamos datos verificados de 365Scores. Entre paréntesis se indica el número de partidos por fuente. Los tiros, los pases clave y las grandes ocasiones creadas proceden de las fichas de Yamalverse.',
    empty: 'Datos no disponibles.', inspect: 'Explorar un partido', window: 'Partidos por grupo',
  },
  fr: {
    title: 'Menace offensive', all: 'Les deux équipes', period: 'Toutes les saisons', years: 'Toutes les années',
    box: 'Touches dans la surface', third: 'Passes vers le dernier tiers', shots: 'Tirs',
    key: 'Passes clés', chances: 'Grosses occasions créées', dispossessed: 'Ballons perdus sur tacle',
    previous: 'Précédents', recent: 'Derniers', matches: 'Matchs', games: 'matchs', metric: 'Statistique',
    coverage: 'Couverture', total: 'Total', archive: 'Historique des matchs', source: 'Sources',
    compare: 'La variation nécessite deux groupes complets de même taille. Un tiret indique une donnée manquante, pas un zéro.',
    note: 'Les touches dans la surface adverse, les passes vers le dernier tiers et les ballons perdus sur tacle viennent de FotMob. Si les passes vers le dernier tiers manquent, nous utilisons les données vérifiées de 365Scores. Les nombres entre parenthèses indiquent les matchs par source. Les tirs, les passes clés et les grosses occasions créées proviennent des fiches de Yamalverse.',
    empty: 'Données indisponibles.', inspect: 'Explorer un match', window: 'Matchs par groupe',
  },
  pt: {
    title: 'Ameaça ofensiva', all: 'Ambas as equipes', period: 'Todas as temporadas', years: 'Todos os anos',
    box: 'Toques na área', third: 'Passes para o terço final', shots: 'Finalizações',
    key: 'Passes decisivos', chances: 'Grandes chances criadas', dispossessed: 'Desarmes sofridos',
    previous: 'Anteriores', recent: 'Últimos', matches: 'Jogos', games: 'jogos', metric: 'Estatística',
    coverage: 'Cobertura', total: 'Total', archive: 'Histórico de jogos', source: 'Fontes',
    compare: 'A variação exige dois grupos completos de mesmo tamanho. Um traço indica um dado ausente, não zero.',
    note: 'Os toques na área adversária, passes para o terço final e desarmes sofridos vêm do FotMob. Quando faltam os passes para o terço final, usamos dados verificados do 365Scores. Os números entre parênteses indicam os jogos por fonte. Finalizações, passes decisivos e grandes chances criadas vêm das fichas do Yamalverse.',
    empty: 'Dados indisponíveis.', inspect: 'Analisar um jogo', window: 'Jogos por grupo',
  },
  ca: {
    title: 'Amenaça ofensiva', all: 'Tots dos equips', period: 'Totes les temporades', years: 'Tots els anys',
    box: 'Tocs a l’àrea', third: 'Passades a l’últim terç', shots: 'Xuts',
    key: 'Passades clau', chances: 'Grans ocasions creades', dispossessed: 'Pilotes preses al jugador',
    previous: 'Anteriors', recent: 'Últims', matches: 'Partits', games: 'partits', metric: 'Estadística',
    coverage: 'Cobertura', total: 'Total', archive: 'Historial de partits', source: 'Fonts',
    compare: 'La variació requereix dos grups complets de la mateixa mida. Un guió indica que falta la dada, no un zero.',
    note: 'Els tocs a l’àrea rival, les passades a l’últim terç i les pilotes que li han pres provenen de FotMob. Si falten les passades a l’últim terç, fem servir dades verificades de 365Scores. Les xifres entre parèntesis indiquen els partits per font. Els xuts, les passades clau i les grans ocasions creades provenen de les fitxes de Yamalverse.',
    empty: 'Dades no disponibles.', inspect: 'Explora un partit', window: 'Partits per grup',
  },
};

export function sourceLabel(metric: Metric, { fotmob, scores365 }: ThreatReport['thirdSources']['sample']) {
  if (metric !== 'third') return metric === 'box' || metric === 'dispossessed' ? 'FotMob' : 'Yamalverse';
  return [fotmob ? 'FotMob (' + fotmob + ')' : '', scores365 ? '365Scores (' + scores365 + ')' : '']
    .filter(Boolean).join(' · ') || '–';
}

export function matchSource(game: ThreatGame, metric: Metric) {
  if (game.values[metric] === null) return null;
  if (metric === 'third' && game.thirdSupplement) return { name: '365Scores', url: game.thirdSupplement };
  if (game.source && (metric === 'third' || metric === 'box' || metric === 'dispossessed')) {
    return { name: 'FotMob', url: game.source };
  }
  return null;
}

export function context({ filters }: ThreatReport, locale: SiteLanguage) {
  const t = labels[locale];
  const team = filters.team === 'all' ? t.all : teamName(filters.team === 'club' ? 'Barcelona' : 'Spain', locale);
  const period = filters.season === 'all' ? filters.team === 'international' ? t.years : t.period : filters.season.replace('-', '/');
  return team + ' · ' + period;
}

export function display({ total, covered, played }: ThreatReport['active']['now']) {
  return covered === played && total !== null ? String(total) : '–';
}

export function signed(n: number | null) {
  return n === null ? '–' : (n > 0 ? '+' : '') + n;
}

export function caption(report: ThreatReport, locale: SiteLanguage) {
  const { active: { key, before, now } } = report;
  const t = labels[locale];
  return [
    'Lamine Yamal', context(report, locale), t[key],
    t.recent + ' ' + now.played + ': ' + display(now),
    before.played ? t.previous + ' ' + before.played + ': ' + display(before) : '',
    t.coverage + ': ' + (now.covered + before.covered) + '/' + report.sample.length,
    key === 'third' ? sourceLabel(key, report.thirdSources.sample) : '',
  ].filter(Boolean).join(' · ');
}
