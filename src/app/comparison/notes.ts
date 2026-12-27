import type { SiteLanguage } from '../lib/siteLanguages';

type Notes = {
  error: string; heading: string; age: string; games: string;
  scope: (clubs: string, countries: string) => string;
  opta: string; definition: string; exclusions: string;
  sources: string; log: string; verified: string;
  messi: (games: number) => string; license: string; argentina: string; assists: string;
  ronaldo: (games: number, through: string) => string; independent: string; criteria: string; portugal: string;
  rounding: string; progression: string;
};

export const notes = {
  en: {
    error: 'The match archive is unavailable. Please try again shortly.',
    heading: 'How the comparison works',
    age: 'Same age includes games played on the selected date. We match completed years and days since each birthday. The reference point is Yamal’s last recorded game, not today.',
    games: 'Same games takes each player’s first appearances after filtering by team. The chart stops at the last point covered by every archive. Per 90 uses actual minutes played. A dash means there isn’t enough data.',
    scope: (clubs, countries) => `We count competitive first-team games for ${clubs} and senior appearances for ${countries}, including international friendlies. Coming on as a substitute counts as one game. We exclude club friendlies, youth, Olympic and reserve matches.`,
    opta: 'We use', definition: 'Opta’s Goal Assist definition',
    exclusions: ' for every player. Winning a penalty or free kick, a rebound from a shot, a forced own goal or the pass before an assist does not count.',
    sources: 'Sources and coverage', log: 'Yamalverse match log',
    verified: 'We checked competitive totals through 2 December 2026 against Opta Analyst:',
    messi: n => `First ${n} games from`, license: 'license',
    argentina: 'Argentina dates checked against', assists: 'Opta-definition assist list',
    ronaldo: (n, through) => `First ${n} games through ${through} from`,
    independent: 'This independent archive uses', criteria: 'Opta’s criteria',
    portugal: 'Portugal dates and goals checked against',
    rounding: 'Sources may round substitution minutes differently.', progression: 'Explore Yamal’s progression',
  },
  es: {
    error: 'No se han podido cargar los partidos. Vuelve a intentarlo en unos minutos.',
    heading: 'Cómo se comparan los jugadores',
    age: '«Misma edad» cuenta los partidos hasta la fecha elegida, incluida esa fecha. Comparamos los años cumplidos y los días desde el último cumpleaños. El punto de referencia es el último partido de Yamal, no la fecha de hoy.',
    games: '«Mismos partidos» cuenta las primeras apariciones de cada jugador tras aplicar el filtro de equipo. El gráfico se limita al tramo con datos de todos los jugadores. Las cifras por 90 se calculan con los minutos jugados. Una raya indica que faltan datos.',
    scope: (clubs, countries) => `Incluimos los partidos oficiales del primer equipo de cada club (${clubs}) y los de las selecciones absolutas (${countries}), incluidos los amistosos internacionales. Salir desde el banquillo cuenta como un partido. Se excluyen los amistosos de club, las categorías inferiores, los Juegos Olímpicos y los filiales.`,
    opta: 'Seguimos la', definition: 'definición de asistencia de Opta',
    exclusions: '. Cuenta el último toque de un compañero que prepara el gol. No cuentan los penaltis o faltas provocados, los rechaces de un tiro, los autogoles forzados ni el pase previo a la asistencia.',
    sources: 'Fuentes y cobertura', log: 'Registro de Yamalverse',
    verified: 'Contrastamos los totales oficiales hasta el 2 de diciembre de 2026 con Opta Analyst:',
    messi: n => `Primeros ${n} partidos del archivo de`, license: 'licencia',
    argentina: 'Fechas de Argentina contrastadas con', assists: 'Asistencias según el criterio de Opta',
    ronaldo: (n, through) => `Primeros ${n} partidos hasta el ${through} según`,
    independent: 'Este archivo independiente aplica el', criteria: 'criterio de Opta',
    portugal: 'Fechas y goles de Portugal contrastados con',
    rounding: 'El redondeo de los minutos en las sustituciones puede variar.', progression: 'Ver las temporadas de Yamal',
  },
  fr: {
    error: 'Impossible de charger les matchs. Réessayez dans quelques minutes.',
    heading: 'Comment les joueurs sont comparés',
    age: '« Même âge » inclut les matchs joués à la date choisie. On compare le nombre d’années révolues et de jours écoulés depuis le dernier anniversaire de chaque joueur. La référence est le dernier match enregistré de Yamal, pas la date du jour.',
    games: '« Même nombre de matchs » retient les premiers matchs de chaque joueur après application du filtre par équipe. Le graphique s’arrête au dernier point commun à toutes les archives. Les moyennes par 90 minutes se fondent sur le temps de jeu réel. Un tiret signale des données insuffisantes.',
    scope: (clubs, countries) => `On compte les matchs officiels en équipe première (${clubs}) et les matchs en sélection A (${countries}), y compris les amicaux internationaux. Une entrée en jeu compte pour un match. Les amicaux en club, les matchs des équipes de jeunes et des réserves ainsi que les Jeux olympiques sont exclus.`,
    opta: 'Nous suivons la', definition: 'définition de la passe décisive d’Opta',
    exclusions: '. Seule la dernière touche d’un coéquipier qui amène le but est retenue. Les penalties et coups francs obtenus, les rebonds après un tir, les buts contre son camp provoqués et la passe précédant la passe décisive sont exclus.',
    sources: 'Sources et couverture', log: 'Historique des matchs sur Yamalverse',
    verified: 'Totaux en compétition vérifiés jusqu’au 2 décembre 2026 avec Opta Analyst :',
    messi: n => `Les ${n} premiers matchs des archives de`, license: 'licence',
    argentina: 'Dates des matchs de l’Argentine vérifiées auprès de', assists: 'Passes décisives selon la définition d’Opta',
    ronaldo: (n, through) => `Les ${n} premiers matchs jusqu’au ${through} selon`,
    independent: 'Ces archives indépendantes suivent les', criteria: 'critères d’Opta',
    portugal: 'Dates et buts du Portugal vérifiés auprès de',
    rounding: 'Les sources peuvent arrondir différemment les minutes des remplacements.', progression: 'Voir la progression de Yamal',
  },
  pt: {
    error: 'Não foi possível carregar os jogos. Tente novamente em alguns minutos.',
    heading: 'Como comparamos os jogadores',
    age: '“Mesma idade” inclui os jogos da data selecionada. Comparamos os anos completos e os dias desde o último aniversário de cada jogador. A referência é o último jogo registrado de Yamal, não a data de hoje.',
    games: '“Mesmo nº de jogos” considera as primeiras partidas de cada jogador após a aplicação do filtro por equipe. O gráfico termina no último ponto com dados para todos. As médias por 90 minutos usam os minutos efetivamente jogados. Um traço indica dados insuficientes.',
    scope: (clubs, countries) => `Contamos os jogos oficiais dos times principais (${clubs}) e as partidas das seleções principais (${countries}), incluindo amistosos internacionais. Entrar como reserva conta como um jogo. Excluímos amistosos de clubes, jogos das categorias de base e dos times B, além dos Jogos Olímpicos.`,
    opta: 'Usamos a', definition: 'definição de assistência da Opta',
    exclusions: '. Conta o último toque de um companheiro que prepara o gol. Não contam pênaltis ou faltas sofridas, rebotes de chutes, gols contra provocados nem o passe anterior à assistência.',
    sources: 'Fontes e cobertura', log: 'Histórico de jogos do Yamalverse',
    verified: 'Conferimos os totais de jogos oficiais até 2 de dezembro de 2026 com o Opta Analyst:',
    messi: n => `Primeiros ${n} jogos do arquivo de`, license: 'licença',
    argentina: 'Datas dos jogos da Argentina conferidas com a', assists: 'Assistências segundo o critério da Opta',
    ronaldo: (n, through) => `Primeiros ${n} jogos até ${through} segundo o site`,
    independent: 'Esse arquivo independente segue os', criteria: 'critérios da Opta',
    portugal: 'Datas e gols de Portugal conferidos com a',
    rounding: 'As fontes podem arredondar os minutos das substituições de formas diferentes.', progression: 'Ver a evolução de Yamal',
  },
  ca: {
    error: 'No s’han pogut carregar els partits. Torna-ho a provar d’aquí a uns minuts.',
    heading: 'Com es comparen els jugadors',
    age: '«Mateixa edat» inclou els partits jugats el dia seleccionat. Comparem els anys complerts i els dies transcorreguts des de l’últim aniversari de cada jugador. La referència és l’últim partit registrat de Yamal, no la data d’avui.',
    games: '«Mateix nombre de partits» compta les primeres aparicions de cada jugador després d’aplicar el filtre per equip. El gràfic s’atura a l’últim punt amb dades per a tothom. Les mitjanes per 90 minuts es calculen amb els minuts jugats. Un guió indica que falten dades.',
    scope: (clubs, countries) => `Comptem els partits oficials dels primers equips (${clubs}) i els de les seleccions absolutes (${countries}), inclosos els amistosos internacionals. Sortir des de la banqueta compta com un partit. Se n’exclouen els amistosos de clubs, les categories inferiors, els Jocs Olímpics i els filials.`,
    opta: 'Seguim la', definition: 'definició d’assistència d’Opta',
    exclusions: '. Compta l’últim toc d’un company que prepara el gol. No compten els penals o les faltes provocats, els rebots d’un xut, els autogols forçats ni la passada prèvia a l’assistència.',
    sources: 'Fonts i cobertura', log: 'Registre de partits de Yamalverse',
    verified: 'Hem contrastat els totals oficials fins al 2 de desembre de 2026 amb Opta Analyst:',
    messi: n => `Primers ${n} partits de l’arxiu de`, license: 'llicència',
    argentina: 'Dates dels partits de l’Argentina contrastades amb', assists: 'Assistències segons el criteri d’Opta',
    ronaldo: (n, through) => `Primers ${n} partits fins al ${through} segons`,
    independent: 'Aquest arxiu independent aplica el', criteria: 'criteri d’Opta',
    portugal: 'Dates i gols de Portugal contrastats amb',
    rounding: 'Les fonts poden arrodonir els minuts de les substitucions de manera diferent.', progression: 'Vegeu la progressió de Yamal',
  },
} satisfies Record<SiteLanguage, Notes>;
