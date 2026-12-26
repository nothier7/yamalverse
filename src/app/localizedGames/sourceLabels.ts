import { statLabels } from './statLabels';

export const sources = {
  en: {
    chances: 'Big chances created', key: 'Key passes', duels: 'Duels', fouls: 'Fouls drawn', crosses: 'Crosses',
    penalties: 'Penalties won', touches: 'touches', npxg: 'non-penalty xG', recoveries: 'Ball recoveries',
    heading: 'Data and sources', available: 'Available advanced stats', dash: 'A dash (–) means the stat is unavailable.',
    pending: 'Unconfirmed', different: 'and the archive define progression differently.', rating: 'Rating source',
    advanced: 'Advanced stat sources', attempted: 'attempted', completed: 'completed', h2h: 'Head-to-head history',
    review: 'Match review', report: 'report', assists: 'Assists follow Opta’s definition.', passing: 'Passing & ball progression',
    coverage: 'Archive coverage', correction: 'Report a correction',
  },
  es: {
    chances: 'Grandes ocasiones creadas', key: 'Pases clave', duels: 'Duelos', fouls: 'Faltas recibidas', crosses: 'Centros',
    penalties: 'Penaltis provocados', touches: 'toques', npxg: 'xG sin penaltis', recoveries: 'Recuperaciones de balón',
    heading: 'Datos y fuentes', available: 'Estadísticas avanzadas disponibles', dash: 'Un guion (–) indica que el dato no está disponible.',
    pending: 'Sin confirmar', different: 'y el archivo definen la progresión de forma distinta.', rating: 'Fuente de la nota',
    advanced: 'Fuentes de estadísticas avanzadas', attempted: 'intentos', completed: 'aciertos', h2h: 'Historial entre equipos',
    review: 'Revisión del partido', report: 'crónica', assists: 'Las asistencias siguen el criterio de Opta.', passing: 'Pases y progresión del balón',
    coverage: 'Cobertura del archivo', correction: 'Notificar un error (en inglés)',
  },
  fr: {
    ...statLabels.fr, duels: 'Duels', crosses: 'Centres',
    heading: 'Données et sources', available: 'Statistiques avancées disponibles', dash: 'Un tiret (–) indique une donnée indisponible.',
    pending: 'À confirmer', different: 'et les archives définissent différemment la progression du ballon.', rating: 'Source de la note',
    advanced: 'Sources des statistiques avancées', attempted: 'tentatives', completed: 'réussites', h2h: 'Historique des confrontations',
    review: 'Vérification du match', report: 'compte rendu', assists: 'Les passes décisives suivent la définition d’Opta.',
    passing: 'Passes et progression du ballon (EN)', coverage: 'Couverture des archives (EN)', correction: 'Signaler une erreur (EN)',
  },
  pt: {
    ...statLabels.pt, duels: 'Duelos', crosses: 'Cruzamentos',
    heading: 'Dados e fontes', available: 'Estatísticas avançadas disponíveis', dash: 'Um traço (–) indica que o dado não está disponível.',
    pending: 'Sem confirmação', different: 'e o arquivo usam definições diferentes de progressão da bola.', rating: 'Fonte da nota',
    advanced: 'Fontes das estatísticas avançadas', attempted: 'tentativas', completed: 'acertos', h2h: 'Histórico de confrontos',
    review: 'Revisão do jogo', report: 'crônica', assists: 'As assistências seguem os critérios da Opta.',
    passing: 'Passes e progressão da bola (EN)', coverage: 'Cobertura do arquivo (EN)', correction: 'Informar um erro (EN)',
  },
  ca: {
    ...statLabels.ca, duels: 'Duels', crosses: 'Centrades',
    heading: 'Dades i fonts', available: 'Estadístiques avançades disponibles', dash: 'Un guió (–) indica que no hi ha dades.',
    pending: 'Sense confirmar', different: 'i l’arxiu defineixen la progressió de la pilota de manera diferent.', rating: 'Font de la nota',
    advanced: 'Fonts de les estadístiques avançades', attempted: 'intents', completed: 'encerts', h2h: 'Historial d’enfrontaments',
    review: 'Revisió del partit', report: 'crònica', assists: 'Les assistències segueixen el criteri d’Opta.',
    passing: 'Passades i progressió de la pilota (EN)', coverage: 'Cobertura de l’arxiu (EN)', correction: 'Notifica un error (EN)',
  },
};
