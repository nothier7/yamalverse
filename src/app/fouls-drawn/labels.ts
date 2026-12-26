import { competitionName as footballCompetition, teamName } from '../lib/footballNames.ts';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages.ts';
import type { PressureFilters, PressureReport } from '../lib/pressure';

const en = {
  title: 'Lamine Yamal: dribbles & fouls drawn',
  metaTitle: 'Lamine Yamal Fouls Drawn & Dribbles by Opponent',
  description: 'Who fouls Lamine Yamal most? Compare his fouls drawn, successful dribbles per 90 and duel success by opponent, Barcelona season and calendar year with Spain.',
  intro: 'Each dot is an opponent. Select one to compare Yamal’s successful dribbles and fouls drawn per 90 minutes.',
  season: 'Season', year: 'Year', all: 'All competitions', team: 'Team', competition: 'Competition',
  allSeasons: 'All seasons', allYears: 'All years', bySeason: 'By season', byYear: 'By year',
  dribbles: 'Successful dribbles', fouls: 'Fouls drawn', duels: 'Duels won', opponents: 'Opponents',
  game: 'game', games: 'games', shortDribbles: 'Dribbles', shortFouls: 'Fouls',
  minimum: 'Minimum minutes', none: 'No opponents meet this minimum.', minutes: 'minutes',
  limited: 'The minimum applies only to opponents in the chart and ranking. Fouls drawn can happen anywhere, not just on dribbles.',
  method: 'Both rates use the same games with recorded minutes, successful dribbles and fouls drawn. Duel success divides total wins by total attempts in games with both counts. Fractions show games covered.',
  paired: 'Only games with both counts recorded', matches: 'View matches', vs: 'vs',
  ranking: 'Opponents ranked by fouls drawn per 90', empty: 'Match data is temporarily unavailable.',
  more: 'More stats', dribblesByMatch: 'Dribbles by match', shooting: 'Shooting', playmaking: 'Playmaking', coverage: 'Data coverage',
};

export const text = {
  en,
  es: {
    title: 'Lamine Yamal: regates y faltas recibidas',
    metaTitle: 'Lamine Yamal: faltas recibidas y regates por rival',
    description: '¿Quién le hace más faltas a Lamine Yamal? Compara sus faltas recibidas, regates y duelos ganados por rival y temporada con el Barcelona y por año con España.',
    intro: 'Cada punto representa a un rival. Selecciona uno para comparar los regates y las faltas que recibe Yamal por 90 minutos.',
    season: 'Temporada', year: 'Año', all: 'Todas las competiciones', team: 'Equipo', competition: 'Competición',
    allSeasons: 'Todas las temporadas', allYears: 'Todos los años', bySeason: 'Por temporada', byYear: 'Por año',
    dribbles: 'Regates logrados', fouls: 'Faltas recibidas', duels: 'Duelos ganados', opponents: 'Rivales',
    game: 'partido', games: 'partidos', shortDribbles: 'Regates', shortFouls: 'Faltas',
    minimum: 'Minutos mínimos', none: 'Ningún rival alcanza este mínimo.', minutes: 'minutos',
    limited: 'El mínimo solo afecta al gráfico y a la clasificación de rivales. Las faltas no tienen por qué producirse durante un regate.',
    method: 'Las tasas por 90 incluyen solo partidos con minutos, regates y faltas registrados. Los duelos se calculan dividiendo el total de ganados entre el total de disputados en partidos con ambos datos. Las fracciones indican la cobertura.',
    paired: 'Solo partidos con ambos datos', matches: 'Ver partidos', vs: 'vs',
    ranking: 'Rivales por faltas recibidas por 90 minutos', empty: 'Los datos no están disponibles en este momento.',
    more: 'Más estadísticas', dribblesByMatch: 'Regates por partido', shooting: 'Remates', playmaking: 'Creación de juego', coverage: 'Cobertura de datos',
  },
  fr: {
    title: 'Lamine Yamal : dribbles et fautes subies',
    metaTitle: 'Lamine Yamal : fautes subies et dribbles par adversaire',
    description: 'Qui commet le plus de fautes sur Lamine Yamal ? Comparez ses fautes subies, dribbles réussis et duels gagnés par adversaire, saison avec Barcelone ou année avec l’Espagne.',
    intro: 'Chaque point représente un adversaire. Sélectionnez-en un pour comparer les dribbles réussis et les fautes subies par Yamal par tranche de 90 minutes.',
    season: 'Saison', year: 'Année', all: 'Toutes les compétitions', team: 'Équipe', competition: 'Compétition',
    allSeasons: 'Toutes les saisons', allYears: 'Toutes les années', bySeason: 'Par saison', byYear: 'Par année',
    dribbles: 'Dribbles réussis', fouls: 'Fautes subies', duels: 'Duels gagnés', opponents: 'Adversaires',
    game: 'match', games: 'matchs', shortDribbles: 'Dribbles', shortFouls: 'Fautes',
    minimum: 'Minimum de minutes', none: 'Aucun adversaire n’atteint ce minimum.', minutes: 'minutes',
    limited: 'Le minimum ne concerne que les adversaires du graphique et du classement. Yamal peut aussi subir des fautes sans dribbler.',
    method: 'Les deux moyennes par 90 minutes portent sur les mêmes matchs, avec minutes, dribbles réussis et fautes subies renseignés. Le taux de duels gagnés correspond au total des duels gagnés divisé par celui des duels disputés dans les matchs où ces deux données existent. Les fractions indiquent la part des matchs couverts.',
    paired: 'Matchs avec les deux données uniquement', matches: 'Voir les matchs', vs: 'contre',
    ranking: 'Adversaires classés par fautes subies par 90 minutes', empty: 'Les données des matchs sont temporairement indisponibles.',
    more: 'Autres statistiques', dribblesByMatch: 'Dribbles par match', shooting: 'Tirs', playmaking: 'Création de jeu', coverage: 'Couverture des données',
  },
  pt: {
    title: 'Lamine Yamal: dribles e faltas sofridas',
    metaTitle: 'Lamine Yamal: faltas sofridas e dribles por adversário',
    description: 'Quem mais faz faltas em Lamine Yamal? Compare faltas sofridas, dribles certos e duelos vencidos por adversário, temporada pelo Barcelona ou ano pela Espanha.',
    intro: 'Cada ponto representa um adversário. Selecione um para comparar os dribles certos e as faltas sofridas por Yamal a cada 90 minutos.',
    season: 'Temporada', year: 'Ano', all: 'Todas as competições', team: 'Equipe', competition: 'Competição',
    allSeasons: 'Todas as temporadas', allYears: 'Todos os anos', bySeason: 'Por temporada', byYear: 'Por ano',
    dribbles: 'Dribles certos', fouls: 'Faltas sofridas', duels: 'Duelos vencidos', opponents: 'Adversários',
    game: 'jogo', games: 'jogos', shortDribbles: 'Dribles', shortFouls: 'Faltas',
    minimum: 'Mínimo de minutos', none: 'Nenhum adversário atinge esse mínimo.', minutes: 'minutos',
    limited: 'O mínimo só vale para os adversários do gráfico e da classificação. Yamal também pode sofrer faltas sem estar driblando.',
    method: 'As duas médias por 90 minutos usam os mesmos jogos, com registros de minutos, dribles certos e faltas sofridas. A taxa de duelos vencidos divide o total de vitórias pelo total de duelos disputados nos jogos com os dois dados. As frações indicam quantos jogos têm dados.',
    paired: 'Apenas jogos com os dois dados registrados', matches: 'Ver jogos', vs: 'contra',
    ranking: 'Adversários por faltas sofridas a cada 90 minutos', empty: 'Os dados dos jogos estão temporariamente indisponíveis.',
    more: 'Mais estatísticas', dribblesByMatch: 'Dribles por jogo', shooting: 'Finalizações', playmaking: 'Criação de jogadas', coverage: 'Cobertura dos dados',
  },
  ca: {
    title: 'Lamine Yamal: regats i faltes rebudes',
    metaTitle: 'Lamine Yamal: faltes rebudes i regats per rival',
    description: 'Qui fa més faltes a Lamine Yamal? Compara les faltes rebudes, els regats reeixits i els duels guanyats per rival, per temporada amb el Barcelona o per any amb Espanya.',
    intro: 'Cada punt representa un rival. Tria’n un per comparar els regats reeixits i les faltes que rep Yamal per cada 90 minuts.',
    season: 'Temporada', year: 'Any', all: 'Totes les competicions', team: 'Equip', competition: 'Competició',
    allSeasons: 'Totes les temporades', allYears: 'Tots els anys', bySeason: 'Per temporada', byYear: 'Per any',
    dribbles: 'Regats reeixits', fouls: 'Faltes rebudes', duels: 'Duels guanyats', opponents: 'Rivals',
    game: 'partit', games: 'partits', shortDribbles: 'Regats', shortFouls: 'Faltes',
    minimum: 'Mínim de minuts', none: 'Cap rival arriba a aquest mínim.', minutes: 'minuts',
    limited: 'El mínim només afecta els rivals del gràfic i de la classificació. Yamal també pot rebre faltes quan no està regatejant.',
    method: 'Les dues mitjanes per 90 minuts es basen en els mateixos partits, amb dades de minuts, regats reeixits i faltes rebudes. El percentatge de duels guanyats es calcula dividint el total de duels guanyats pel de disputats en els partits amb totes dues dades. Les fraccions indiquen quants partits tenen dades.',
    paired: 'Només partits amb totes dues dades', matches: 'Veure partits', vs: 'contra',
    ranking: 'Rivals per faltes rebudes cada 90 minuts', empty: 'Les dades dels partits no estan disponibles temporalment.',
    more: 'Més estadístiques', dribblesByMatch: 'Regats per partit', shooting: 'Xuts', playmaking: 'Creació de joc', coverage: 'Cobertura de dades',
  },
} satisfies Record<SiteLanguage, typeof en>;

export const games = (count: number, locale: SiteLanguage) => count === 1 ? text[locale].game : text[locale].games;
export const competitionName = (name: string, locale: SiteLanguage) =>
  name === 'all' ? text[locale].all : footballCompetition(name, locale);

export function context(filters: PressureFilters, locale: SiteLanguage) {
  const club = filters.team === 'Club';
  const t = text[locale];
  return [
    teamName(club ? 'Barcelona' : 'Spain', locale),
    competitionName(filters.competition, locale),
    filters.period?.split(':')[1] ?? (club ? t.allSeasons : t.allYears),
  ].join(' · ');
}

export function format(value: number | null, locale: SiteLanguage, digits = 2) {
  return value === null ? '–' : value.toLocaleString(languageTag[locale], { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function rate(value: number | null, locale: SiteLanguage) {
  return value === null ? '–' : format(value, locale, 1) + '%';
}

export function chartSummary({ filters, opponents }: PressureReport, locale: SiteLanguage) {
  const point = opponents.find(p => p.slug === filters.opponent) ?? opponents[0];
  const t = text[locale];
  const title = context(filters, locale);
  if (!point) return title + ' · ' + t.none;
  return [title, t.vs + ' ' + teamName(point.name, locale), t.dribbles + ' / 90: ' + format(point.x, locale),
    t.fouls + ' / 90: ' + format(point.y, locale), point.minutes + ' min'].join(' · ');
}
