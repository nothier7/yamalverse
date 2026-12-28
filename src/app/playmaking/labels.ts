import { statLabels } from '../localizedGames/statLabels.ts';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages.ts';
import type { Metric, MetricLine, PlayFilters, PlayReport } from '../lib/playmaking';

export const labels = {
  en: {
    title: 'Lamine Yamal Key Passes, Assists & Chances Created',
    description: 'Explore Lamine Yamal’s key passes, big chances created, crosses and assists for Barcelona and Spain. Compare seasons, top opponents and per-90 rates.',
    pageTitle: 'Lamine Yamal playmaking',
    'key-passes': 'Key passes', 'big-chances': 'Big chances created',
    crosses: 'Accurate crosses', assists: 'Assists',
    Club: 'Barcelona', International: 'Spain', all: 'All teams',
    per90: 'Per 90', total: 'Total', remaining: 'Other games', coverage: 'Coverage',
    missing: 'Not recorded', match: 'game', matches: 'games',
    both: 'Barcelona & Spain', career: 'Career', team: 'Team', view: 'Display', stat: 'Statistic',
    minutes: 'covered minutes', dash: 'A dash means data is unavailable.',
    partial: 'Matches with data may not represent the full period.',
    unavailable: 'Couldn’t load matches. Refresh the page to try again.',
    note: 'Totals include only matches where the stat was recorded. Per 90 uses the minutes from those matches, not an average of season rates.',
    related: 'Related records', sources: 'Sources and coverage', bigGames: 'Big games', archive: 'All matches',
    trend: 'Progression', reset: 'Show full career',
    selection: 'Select a row to filter the matches. Coverage shows games with data / appearances.',
    opponents: 'By opponent', cutoff: 'Opponent ranking cutoff',
    ranking: 'UEFA club and FIFA national team rankings. Other games include opponents without a verified ranking.',
    best: 'Best performances', totals: 'Match totals', empty: 'No games with a positive recorded count.',
    posterNote: 'Recorded matches only · UEFA and FIFA rankings', competitions: 'All competitions',
  },
  es: {
    title: 'Lamine Yamal: pases clave, asistencias y ocasiones creadas',
    description: 'Consulta los pases clave, las grandes ocasiones creadas, los centros y las asistencias de Lamine Yamal por temporada del Barcelona y por año con España.',
    pageTitle: 'Lamine Yamal: creación de juego',
    'key-passes': 'Pases clave', 'big-chances': 'Grandes ocasiones creadas',
    crosses: 'Centros acertados', assists: 'Asistencias',
    Club: 'Barcelona', International: 'España', all: 'Todos',
    per90: 'Por 90', total: 'Total', remaining: 'Otros partidos', coverage: 'Cobertura',
    missing: 'Sin datos', match: 'partido', matches: 'partidos',
    both: 'Barcelona y España', career: 'Toda la carrera', team: 'Equipo', view: 'Vista', stat: 'Estadística',
    minutes: 'minutos con datos', dash: 'Un guion indica que faltan datos.',
    partial: 'Los partidos con datos pueden no representar todo el período.',
    unavailable: 'No se pudieron cargar los partidos. Recarga la página.',
    note: 'Los totales solo incluyen los partidos con datos para cada estadística. Las cifras por 90 usan los minutos de esos partidos, sin promediar las medias por temporada.',
    related: 'Más estadísticas', sources: 'Fuentes y cobertura', bigGames: 'Grandes partidos', archive: 'Todos los partidos',
    trend: 'Evolución', reset: 'Ver toda la carrera',
    selection: 'Elige una fila para filtrar los partidos. Cobertura: partidos con datos / partidos jugados.',
    opponents: 'Por rival', cutoff: 'Corte del ranking',
    ranking: 'Ranking UEFA de clubes y FIFA de selecciones. Otros partidos incluye rivales sin clasificación verificada.',
    best: 'Mejores partidos', totals: 'Total del partido', empty: 'Ningún partido con un valor positivo registrado.',
    posterNote: 'Solo partidos con datos · Clasificación UEFA y FIFA', competitions: 'Todas las competiciones',
  },
  fr: {
    title: 'Lamine Yamal : passes clés, passes décisives et occasions créées',
    description: 'Comparez les passes clés, les grosses occasions créées, les centres et les passes décisives de Lamine Yamal par saison avec Barcelone et par année avec l’Espagne.',
    pageTitle: 'Lamine Yamal : création de jeu',
    'key-passes': statLabels.fr.key, 'big-chances': statLabels.fr.chances,
    crosses: statLabels.fr.crosses, assists: 'Passes décisives',
    Club: 'Barcelone', International: 'Espagne', all: 'Tous',
    per90: 'Par 90 min', total: 'Total', remaining: 'Autres matchs', coverage: 'Couverture',
    missing: 'Non renseigné', match: 'match', matches: 'matchs',
    both: 'Barcelone et l’Espagne', career: 'Carrière', team: 'Équipe', view: 'Affichage', stat: 'Statistique',
    minutes: 'minutes avec données', dash: 'Un tiret indique une donnée manquante.',
    partial: 'Les matchs avec données ne sont pas forcément représentatifs de toute la période.',
    unavailable: 'Impossible de charger les matchs. Actualisez la page pour réessayer.',
    note: 'Pour chaque statistique, seuls les matchs où elle est renseignée comptent dans le total. Le calcul par 90 minutes se fonde sur les minutes de ces matchs et non sur la moyenne des saisons.',
    related: 'Autres statistiques', sources: 'Sources et couverture', bigGames: 'Grands matchs', archive: 'Tous les matchs',
    trend: 'Évolution', reset: 'Voir toute la carrière',
    selection: 'Sélectionnez une ligne pour filtrer les matchs. Couverture : matchs avec données / matchs joués.',
    opponents: 'Par adversaire', cutoff: 'Seuil du classement des adversaires',
    ranking: 'Classement UEFA des clubs et classement FIFA des sélections. Les autres matchs incluent les adversaires sans classement vérifié.',
    best: 'Meilleures performances', totals: 'Totaux par match', empty: 'Aucun match avec une valeur enregistrée supérieure à zéro.',
    posterNote: 'Matchs avec données uniquement · Classements UEFA et FIFA', competitions: 'Toutes compétitions',
  },
  pt: {
    title: 'Lamine Yamal: passes-chave, assistências e chances criadas',
    description: 'Compare os passes-chave, as grandes chances criadas, os cruzamentos e as assistências de Lamine Yamal por temporada pelo Barcelona e por ano pela Espanha.',
    pageTitle: 'Lamine Yamal: criação de jogadas',
    'key-passes': statLabels.pt.key, 'big-chances': statLabels.pt.chances,
    crosses: statLabels.pt.crosses, assists: 'Assistências',
    Club: 'Barcelona', International: 'Espanha', all: 'Todos',
    per90: 'Por 90 min', total: 'Total', remaining: 'Outros jogos', coverage: 'Cobertura',
    missing: 'Sem dados', match: 'jogo', matches: 'jogos',
    both: 'Barcelona e Espanha', career: 'Carreira', team: 'Equipe', view: 'Exibição', stat: 'Estatística',
    minutes: 'minutos com dados', dash: 'Um traço indica que faltam dados.',
    partial: 'Os jogos com dados podem não representar todo o período.',
    unavailable: 'Não foi possível carregar os jogos. Atualize a página para tentar novamente.',
    note: 'Os totais incluem apenas os jogos com dados para cada estatística. O cálculo por 90 minutos usa os minutos desses jogos, sem tirar a média das temporadas.',
    related: 'Mais estatísticas', sources: 'Fontes e cobertura', bigGames: 'Grandes jogos', archive: 'Todos os jogos',
    trend: 'Evolução', reset: 'Ver toda a carreira',
    selection: 'Selecione uma linha para filtrar os jogos. Cobertura: jogos com dados / jogos disputados.',
    opponents: 'Por adversário', cutoff: 'Limite do ranking dos adversários',
    ranking: 'Ranking da UEFA para clubes e da FIFA para seleções. Os outros jogos incluem adversários sem classificação verificada.',
    best: 'Melhores atuações', totals: 'Totais por jogo', empty: 'Nenhum jogo com valor registrado acima de zero.',
    posterNote: 'Apenas jogos com dados · Rankings da UEFA e da FIFA', competitions: 'Todas as competições',
  },
  ca: {
    title: 'Lamine Yamal: passades clau, assistències i ocasions creades',
    description: 'Compara les passades clau, les grans ocasions creades, les centrades i les assistències de Lamine Yamal per temporada amb el Barcelona i per any amb Espanya.',
    pageTitle: 'Lamine Yamal: creació de joc',
    'key-passes': statLabels.ca.key, 'big-chances': statLabels.ca.chances,
    crosses: statLabels.ca.crosses, assists: 'Assistències',
    Club: 'Barcelona', International: 'Espanya', all: 'Tots',
    per90: 'Per 90 min', total: 'Total', remaining: 'Altres partits', coverage: 'Cobertura',
    missing: 'Sense dades', match: 'partit', matches: 'partits',
    both: 'Barcelona i Espanya', career: 'Trajectòria', team: 'Equip', view: 'Vista', stat: 'Estadística',
    minutes: 'minuts amb dades', dash: 'Un guió indica que falten dades.',
    partial: 'Els partits amb dades poden no ser representatius de tot el període.',
    unavailable: 'No s’han pogut carregar els partits. Torna a carregar la pàgina.',
    note: 'Els totals només inclouen els partits amb dades per a cada estadística. Les xifres per 90 minuts es calculen amb els minuts d’aquests partits, no amb la mitjana de les temporades.',
    related: 'Més estadístiques', sources: 'Fonts i cobertura', bigGames: 'Grans partits', archive: 'Tots els partits',
    trend: 'Evolució', reset: 'Mostra tota la trajectòria',
    selection: 'Tria una fila per filtrar els partits. Cobertura: partits amb dades / partits jugats.',
    opponents: 'Per rival', cutoff: 'Llindar de la classificació dels rivals',
    ranking: 'Classificació de la UEFA per a clubs i de la FIFA per a seleccions. Els altres partits inclouen rivals sense classificació verificada.',
    best: 'Millors partits', totals: 'Totals per partit', empty: 'Cap partit amb un valor registrat superior a zero.',
    posterNote: 'Només partits amb dades · Classificacions de la UEFA i la FIFA', competitions: 'Totes les competicions',
  },
} satisfies Record<SiteLanguage, Record<Metric, string> & Record<string, string>>;

export const definitions = {
  en: {
    'key-passes': 'The final pass before a teammate shoots without scoring. Assists count separately. Incomplete matches are excluded here, but their known shots appear in Chances by teammate.',
    'big-chances': 'Passes that put a teammate in a clear scoring position. Only explicitly reported chances count.',
    crosses: 'Crosses that reached a teammate. Accuracy uses games with both completed and attempted crosses.',
    assists: 'The final touch before a teammate scores, following Opta’s definition. Winning a penalty does not count.',
  },
  es: {
    'key-passes': 'Último pase antes de un remate que no acaba en gol. Las asistencias se cuentan aparte. Los partidos incompletos se excluyen aquí, pero sus remates confirmados aparecen en Ocasiones por compañero.',
    'big-chances': 'Pases que dejan a un compañero en una posición clara de gol. Solo contamos las ocasiones registradas.',
    crosses: 'Centros que llegaron a un compañero. La precisión solo incluye partidos con centros acertados e intentados.',
    assists: 'Último toque antes del gol de un compañero, según el criterio de Opta. Provocar un penalti no cuenta.',
  },
  fr: {
    'key-passes': 'Dernière passe avant un tir qui ne donne pas de but. Les passes décisives comptent à part. Les matchs incomplets sont exclus ici, mais leurs tirs confirmés figurent dans Occasions par coéquipier.',
    'big-chances': 'Passes qui offrent à un coéquipier une occasion nette de marquer. Seules les occasions explicitement recensées comptent.',
    crosses: 'Centres reçus par un coéquipier. La précision ne tient compte que des matchs où les centres réussis et tentés sont renseignés.',
    assists: 'Dernière touche avant le but d’un coéquipier, selon la définition d’Opta. Obtenir un penalty ne compte pas.',
  },
  pt: {
    'key-passes': 'Último passe antes de uma finalização que não resulta em gol. As assistências contam à parte. Jogos incompletos ficam de fora aqui, mas os chutes confirmados aparecem em Chances por companheiro.',
    'big-chances': 'Passes que deixam um companheiro em condição clara de marcar. Só entram na conta as chances registradas como tal.',
    crosses: 'Cruzamentos que chegaram a um companheiro. A precisão considera apenas os jogos com dados de cruzamentos certos e tentados.',
    assists: 'Último toque antes do gol de um companheiro, segundo o critério da Opta. Sofrer um pênalti não conta.',
  },
  ca: {
    'key-passes': 'Última passada abans d’un xut que no acaba en gol. Les assistències es compten a part. Aquí excloem els partits incomplets, però els xuts confirmats apareixen a Ocasions per company.',
    'big-chances': 'Passades que deixen un company en una posició clara de gol. Només compten les ocasions registrades com a tals.',
    crosses: 'Centrades que han arribat a un company. La precisió només inclou els partits amb dades de centrades bones i intentades.',
    assists: 'Últim toc abans del gol d’un company, segons el criteri d’Opta. Provocar un penal no compta.',
  },
} satisfies Record<SiteLanguage, Record<Metric, string>>;

const decimal = Object.fromEntries(Object.entries(languageTag).map(([locale, tag]) =>
  [locale, new Intl.NumberFormat(tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 })]));

export function display(line: MetricLine, mode: PlayFilters['mode'], locale: SiteLanguage) {
  const value = line[mode];
  return value === null ? '–' : mode === 'per90' ? decimal[locale].format(value) : String(value);
}

export function covered(line: MetricLine, mode: PlayFilters['mode']) {
  return (mode === 'per90' ? line.ratedCount : line.count) + '/' + line.games;
}

export function context({ filters, period }: PlayReport, locale: SiteLanguage) {
  const names = labels[locale];
  const team = filters.scope === 'all' ? names.both : names[filters.scope];
  return team + ' · ' + (period?.label ?? names.career);
}

export function chartAlt(report: PlayReport, locale: SiteLanguage) {
  const { filters: { stat, top, mode }, line, ranked, remaining } = report;
  const names = labels[locale];
  return [
    'Lamine Yamal', context(report, locale), names[stat] + ' · ' + names[mode] + ': ' + display(line, mode, locale),
    covered(line, mode) + ' ' + (line.games === 1 ? names.match : names.matches),
    'Top ' + top + ': ' + display(ranked, mode, locale),
    names.remaining + ': ' + display(remaining, mode, locale),
  ].join(' · ');
}
