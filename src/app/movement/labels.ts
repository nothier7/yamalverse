import type { Movement } from '../lib/movement';
import { teamName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';

const labels = {
  en: {
    page: 'Off the ball & breaking lines', cup: '2026 World Cup', all: 'All 8 matches',
    offers: 'Offers to receive', found: 'Received', moves: 'How Yamal got open',
    in_front: 'In front', in_between: 'Between lines', out_to_in: 'Outside to inside',
    in_to_out: 'Inside to outside', in_behind: 'In behind', no_movement: 'Stationary',
    breaks: 'Line breaks', success: 'Completed', types: 'Attempts by type', paths: 'Attempts by direction',
    pass: 'Pass', cross: 'Cross', ball_progression: 'Carry', through: 'Through', around: 'Around', over: 'Over',
    note: 'A run, a gesture or a change of body position can signal that Yamal is available. FIFA reports how often he received the ball overall, not for each movement.',
    definition: 'A line break takes the ball past a line of opponents. These counts include unsuccessful attempts.',
    matches: 'Match by match', sources: 'FIFA reports', match: 'Match', speed: 'Speed & distance',
    summary: (n: Movement) => `Spain found Yamal on ${n.received} of his ${n.total} offers. He made ${n.moves[0].count} offers in behind the defence.`,
    detail: (n: Movement) => `He completed ${n.completed} of ${n.attempted} line breaks.`,
  },
  es: {
    page: 'Desmarques y rupturas de líneas', cup: 'Mundial 2026', all: 'Los 8 partidos',
    offers: 'Ofrecimientos', found: 'Recepciones', moves: 'Cómo se ofreció Yamal',
    in_front: 'Por delante', in_between: 'Entre líneas', out_to_in: 'De fuera hacia dentro',
    in_to_out: 'De dentro hacia fuera', in_behind: 'A la espalda', no_movement: 'En estático',
    breaks: 'Rupturas de líneas', success: 'Completadas', types: 'Intentos por tipo', paths: 'Intentos por dirección',
    pass: 'Pase', cross: 'Centro', ball_progression: 'Conducción', through: 'Entre rivales', around: 'Por fuera', over: 'Por arriba',
    note: 'Yamal puede pedir el balón con una carrera, un gesto o un cambio de postura. La FIFA indica cuántas veces recibió el balón en total, no por movimiento.',
    definition: 'Romper una línea es superar con el balón una línea de rivales. Se incluyen también los intentos fallidos.',
    matches: 'Partido a partido', sources: 'Informes de la FIFA', match: 'Partido', speed: 'Velocidad y distancia',
    summary: (n: Movement) => `Yamal recibió el balón en ${n.received} de sus ${n.total} ofrecimientos. En ${n.moves[0].count} ocasiones se ofreció a la espalda de la defensa.`,
    detail: (n: Movement) => `Completó ${n.completed} de ${n.attempted} intentos de romper líneas.`,
  },
  fr: {
    page: 'Appels et lignes cassées', cup: 'Coupe du monde 2026', all: 'Les 8 matchs',
    offers: 'Solutions proposées', found: 'Réceptions', moves: 'Comment Yamal se rend disponible',
    in_front: 'Devant le bloc', in_between: 'Entre les lignes', out_to_in: 'Vers l’intérieur',
    in_to_out: 'Vers l’extérieur', in_behind: 'Dans le dos', no_movement: 'Sans mouvement',
    breaks: 'Lignes cassées', success: 'Réussites', types: 'Tentatives par geste', paths: 'Tentatives par direction',
    pass: 'Passe', cross: 'Centre', ball_progression: 'Conduite', through: 'Entre les joueurs', around: 'Sur les côtés', over: 'Par-dessus',
    note: 'Une course, un geste ou un changement de posture peut signaler que Yamal est disponible. La FIFA donne le nombre total de réceptions, sans les ventiler par mouvement.',
    definition: 'Casser une ligne, c’est faire passer le ballon au-delà d’une ligne adverse. Les totaux incluent les tentatives manquées.',
    matches: 'Match par match', sources: 'Rapports de la FIFA', match: 'Match', speed: 'Vitesse et distance',
    summary: (n: Movement) => `Yamal a reçu le ballon ${n.received} fois sur ${n.total} solutions proposées. Il a fait ${n.moves[0].count} appels dans le dos de la défense.`,
    detail: (n: Movement) => `Il a réussi ${n.completed} de ses ${n.attempted} tentatives pour casser les lignes.`,
  },
  pt: {
    page: 'Movimentação e quebras de linha', cup: 'Copa do Mundo 2026', all: 'Os 8 jogos',
    offers: 'Opções de passe', found: 'Recepções', moves: 'Como Yamal se apresentou',
    in_front: 'À frente', in_between: 'Entre linhas', out_to_in: 'De fora para dentro',
    in_to_out: 'De dentro para fora', in_behind: 'Nas costas', no_movement: 'Parado',
    breaks: 'Quebras de linha', success: 'Completas', types: 'Tentativas por tipo', paths: 'Tentativas por direção',
    pass: 'Passe', cross: 'Cruzamento', ball_progression: 'Condução', through: 'Entre rivais', around: 'Por fora', over: 'Por cima',
    note: 'Yamal pode pedir a bola com uma corrida, um gesto ou uma mudança de postura. A FIFA informa o total de recepções, sem separar por movimento.',
    definition: 'Quebrar uma linha é fazer a bola passar por uma linha de adversários. As tentativas sem sucesso também entram na conta.',
    matches: 'Jogo a jogo', sources: 'Relatórios da FIFA', match: 'Jogo', speed: 'Velocidade e distância',
    summary: (n: Movement) => `Yamal recebeu a bola em ${n.received} das ${n.total} vezes que se apresentou para o passe. Em ${n.moves[0].count} delas, buscou as costas da defesa.`,
    detail: (n: Movement) => `Completou ${n.completed} de ${n.attempted} tentativas de quebrar linhas.`,
  },
  ca: {
    page: 'Desmarcatges i trencaments de línies', cup: 'Mundial 2026', all: 'Els 8 partits',
    offers: 'Oferiments', found: 'Recepcions', moves: 'Com es va oferir Yamal',
    in_front: 'Per davant', in_between: 'Entre línies', out_to_in: 'De fora cap a dins',
    in_to_out: 'De dins cap a fora', in_behind: 'A l’esquena', no_movement: 'En estàtic',
    breaks: 'Trencaments de línies', success: 'Completats', types: 'Intents per tipus', paths: 'Intents per direcció',
    pass: 'Passada', cross: 'Centrada', ball_progression: 'Conducció', through: 'Entre rivals', around: 'Per fora', over: 'Per sobre',
    note: 'Yamal pot demanar la pilota amb una cursa, un gest o un canvi de postura. La FIFA indica quantes vegades va rebre la pilota en total, no per moviment.',
    definition: 'Trencar una línia és superar amb la pilota una línia de rivals. Els recomptes inclouen els intents fallits.',
    matches: 'Partit a partit', sources: 'Informes de la FIFA', match: 'Partit', speed: 'Velocitat i distància',
    summary: (n: Movement) => `Yamal va rebre la pilota en ${n.received} dels seus ${n.total} oferiments. En ${n.moves[0].count} ocasions es va oferir a l’esquena de la defensa.`,
    detail: (n: Movement) => `Va completar ${n.completed} de ${n.attempted} intents de trencar línies.`,
  },
};

export function context({ game }: Movement, locale: SiteLanguage) {
  return game ? 'vs ' + teamName(game.opponent, locale) : labels[locale].all;
}

export default labels;
