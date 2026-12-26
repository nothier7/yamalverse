import type { Metadata } from 'next';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages.ts';

export const copy = {
  en: {
    title: 'Lamine Yamal Dribble Stats and Best Matches',
    description: 'Browse Lamine Yamal’s best dribbling performances and compare his completed take-ons, success rate and dribbles per 90 by competition.',
    heading: 'Dribbles', intro: 'Lamine Yamal’s take-ons, from competition totals to his best games.',
    compare: 'Compare dribbles and fouls drawn by opponent', coverage: 'Data coverage',
    error: 'The match log couldn’t be loaded. Try refreshing the page.',
    explorer: {
      team: 'Team', all: 'All teams', period: 'Period', career: 'All time', seasons: 'Seasons', years: 'Calendar years',
      totals: 'Dribbling totals', recorded: 'Matches with take-on data', timed: 'With minutes recorded',
      trend: 'Dribbling trend', completed: 'Completed', attempted: 'Attempted', successRate: 'Success rate',
      per90: 'Completed per 90', won: 'Won', tries: 'Att',
      best: 'Best dribbling games', order: 'Ranked by completed dribbles.',
      filter: 'Competition for ranked games', allCompetitions: 'All competitions',
      match: 'Match', list: 'Dribbling performances', rank: 'Rank', versus: 'vs',
      opponent: 'Unknown opponent', unknownTeam: 'Unknown team', noScore: 'Score unavailable',
      visible: 'Matches shown', more: 'Show more matches', noAttempts: 'No recorded dribble attempts in these matches.',
      breakdown: 'By competition', note: 'Per 90 includes games with zero attempts.', competition: 'Competition',
      unknown: 'Not recorded', empty: 'No matches in this period.',
    },
  },
  es: {
    title: 'Regates de Lamine Yamal: estadísticas y mejores partidos',
    description: 'Descubre los mejores partidos de Lamine Yamal en el regate y compara sus regates completados, su porcentaje de acierto y su media por 90 minutos en cada competición.',
    heading: 'Regates', intro: 'Los regates de Lamine Yamal, desde los totales por competición hasta sus mejores partidos.',
    compare: 'Compara regates y faltas recibidas por rival', coverage: 'Cobertura de datos',
    error: 'No se pudieron cargar los partidos. Vuelve a cargar la página.',
    explorer: {
      team: 'Equipo', all: 'Todos', period: 'Período', career: 'Toda la carrera', seasons: 'Temporadas', years: 'Años naturales',
      totals: 'Total de regates', recorded: 'Partidos con datos de regates', timed: 'Con minutos registrados',
      trend: 'Evolución de los regates (EN)', completed: 'Completados', attempted: 'Intentados', successRate: 'Acierto',
      per90: 'Completados por 90 min', won: 'Comp.', tries: 'Int.',
      best: 'Mejores partidos de regate', order: 'Ordenados por regates completados.',
      filter: 'Competición de los partidos clasificados', allCompetitions: 'Todas las competiciones',
      match: 'Partido', list: 'Clasificación por regates', rank: 'Puesto', versus: 'contra',
      opponent: 'Rival desconocido', unknownTeam: 'Equipo desconocido', noScore: 'Sin marcador',
      visible: 'Partidos mostrados', more: 'Ver más partidos', noAttempts: 'No se registraron intentos de regate en estos partidos.',
      breakdown: 'Por competición', note: 'La media por 90 minutos incluye partidos sin intentos de regate.', competition: 'Competición',
      unknown: 'Sin registrar', empty: 'No hay partidos en este período.',
    },
  },
  fr: {
    title: 'Dribbles de Lamine Yamal : statistiques et meilleurs matchs',
    description: 'Retrouvez les meilleurs matchs de Lamine Yamal en dribble et comparez ses dribbles réussis, son taux de réussite et sa moyenne par 90 minutes dans chaque compétition.',
    heading: 'Dribbles', intro: 'Les dribbles de Lamine Yamal, des totaux par compétition à ses meilleurs matchs.',
    compare: 'Comparer les dribbles et les fautes subies par adversaire', coverage: 'Couverture des données',
    error: 'Impossible de charger les matchs. Actualisez la page.',
    explorer: {
      team: 'Équipe', all: 'Toutes', period: 'Période', career: 'Toute la carrière', seasons: 'Saisons', years: 'Années civiles',
      totals: 'Total des dribbles', recorded: 'Matchs avec données sur les dribbles', timed: 'Avec temps de jeu connu',
      trend: 'Évolution des dribbles (EN)', completed: 'Réussis', attempted: 'Tentés', successRate: 'Taux de réussite',
      per90: 'Réussis par 90 min', won: 'Réu.', tries: 'Tent.',
      best: 'Meilleurs matchs en dribble', order: 'Classement par nombre de dribbles réussis.',
      filter: 'Compétition du classement', allCompetitions: 'Toutes les compétitions',
      match: 'Match', list: 'Classement des matchs par dribbles réussis', rank: 'Rang', versus: 'contre',
      opponent: 'Adversaire inconnu', unknownTeam: 'Équipe inconnue', noScore: 'Score indisponible',
      visible: 'Matchs affichés', more: 'Voir plus de matchs', noAttempts: 'Aucune tentative de dribble enregistrée lors de ces matchs.',
      breakdown: 'Par compétition', note: 'La moyenne par 90 minutes inclut les matchs sans tentative de dribble.', competition: 'Compétition',
      unknown: 'Non renseignée', empty: 'Aucun match sur cette période.',
    },
  },
  pt: {
    title: 'Dribles de Lamine Yamal: estatísticas e melhores jogos',
    description: 'Veja os melhores jogos de Lamine Yamal no drible e compare os dribles certos, a taxa de acerto e a média por 90 minutos em cada competição.',
    heading: 'Dribles', intro: 'Os dribles de Lamine Yamal, dos totais por competição aos melhores jogos.',
    compare: 'Compare dribles e faltas sofridas por adversário', coverage: 'Cobertura dos dados',
    error: 'Não foi possível carregar os jogos. Recarregue a página.',
    explorer: {
      team: 'Equipe', all: 'Todas', period: 'Período', career: 'Toda a carreira', seasons: 'Temporadas', years: 'Anos',
      totals: 'Total de dribles', recorded: 'Jogos com dados de dribles', timed: 'Com minutos registrados',
      trend: 'Evolução dos dribles (EN)', completed: 'Certos', attempted: 'Tentados', successRate: 'Taxa de acerto',
      per90: 'Certos por 90 min', won: 'Cert.', tries: 'Tent.',
      best: 'Melhores jogos no drible', order: 'Classificação por número de dribles certos.',
      filter: 'Competição da classificação', allCompetitions: 'Todas as competições',
      match: 'Jogo', list: 'Classificação por dribles certos', rank: 'Posição', versus: 'contra',
      opponent: 'Adversário desconhecido', unknownTeam: 'Equipe desconhecida', noScore: 'Placar indisponível',
      visible: 'Jogos exibidos', more: 'Ver mais jogos', noAttempts: 'Nenhuma tentativa de drible registrada nesses jogos.',
      breakdown: 'Por competição', note: 'A média por 90 minutos inclui jogos sem tentativas de drible.', competition: 'Competição',
      unknown: 'Não registrada', empty: 'Nenhum jogo neste período.',
    },
  },
  ca: {
    title: 'Regats de Lamine Yamal: estadístiques i millors partits',
    description: 'Descobreix els millors partits de Lamine Yamal en el regat i compara els regats completats, el percentatge d’encert i la mitjana per 90 minuts en cada competició.',
    heading: 'Regats', intro: 'Els regats de Lamine Yamal, dels totals per competició als seus millors partits.',
    compare: 'Compara regats i faltes rebudes per rival', coverage: 'Cobertura de dades',
    error: 'No s’han pogut carregar els partits. Torna a carregar la pàgina.',
    explorer: {
      team: 'Equip', all: 'Tots', period: 'Període', career: 'Tota la trajectòria', seasons: 'Temporades', years: 'Anys naturals',
      totals: 'Total de regats', recorded: 'Partits amb dades de regats', timed: 'Amb minuts registrats',
      trend: 'Evolució dels regats (EN)', completed: 'Completats', attempted: 'Intentats', successRate: 'Encert',
      per90: 'Completats per 90 min', won: 'Comp.', tries: 'Int.',
      best: 'Millors partits de regat', order: 'Ordenats per regats completats.',
      filter: 'Competició de la classificació', allCompetitions: 'Totes les competicions',
      match: 'Partit', list: 'Classificació per regats', rank: 'Posició', versus: 'contra',
      opponent: 'Rival desconegut', unknownTeam: 'Equip desconegut', noScore: 'Marcador no disponible',
      visible: 'Partits mostrats', more: 'Mostra més partits', noAttempts: 'No s’han registrat intents de regat en aquests partits.',
      breakdown: 'Per competició', note: 'La mitjana per 90 minuts inclou partits sense intents de regat.', competition: 'Competició',
      unknown: 'Sense registrar', empty: 'No hi ha partits en aquest període.',
    },
  },
};

export type ExplorerText = typeof copy.en.explorer;

export function dribblesMetadata(locale: SiteLanguage): Metadata {
  const { title, description } = copy[locale];
  const alternates = siteAlternates('/dribbles', locale);
  const images = ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
      siteName: 'Yamalverse', url: alternates.canonical, title, description, images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
