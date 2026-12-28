import type { SiteLanguage } from '../lib/siteLanguages';

const en = {
  keepers: 'Goalkeepers', saves: 'Saves', goals: 'Goals', matches: 'Matches', all: 'All keepers',
  count: 'On target', goal: 'Shot placement', facing: 'Shooter’s view', approximate: '365Scores placements are approximate.',
  direct: 'Shot record', lineup: 'Full-match lineup', versus: 'Against',
  method: 'Only goals and saves from teammates’ shots after a Yamal pass. Blocks and goal-line clearances are excluded. Where the shot record omits the keeper, both lineups confirm one goalkeeper played the full match.',
  none: 'No linked shots on target for these filters.', missing: 'Unlinked shots on target',
};
export const keeperLabels = {
  en,
  es: {
    keepers: 'Porteros', saves: 'Paradas', goals: 'Goles', matches: 'Partidos', all: 'Todos los porteros',
    count: 'A puerta', goal: 'Colocación del remate', facing: 'Vista del rematador', approximate: 'Las posiciones de 365Scores son aproximadas.',
    direct: 'Registro del remate', lineup: 'Partido completo', versus: 'Contra',
    method: 'Solo goles y paradas tras remates de compañeros a pase de Yamal. Se excluyen los bloqueos y los despejes sobre la línea. Si el remate no indica el portero, dos fuentes confirman que jugó todo el partido.',
    none: 'No hay remates a puerta con portero identificado para estos filtros.', missing: 'Remates a puerta sin portero identificado',
  },
  fr: {
    keepers: 'Gardiens', saves: 'Arrêts', goals: 'Buts', matches: 'Matchs', all: 'Tous les gardiens',
    count: 'Cadrés', goal: 'Placement des tirs', facing: 'Vue du tireur', approximate: 'Les positions de 365Scores sont approximatives.',
    direct: 'Fiche du tir', lineup: 'Match complet', versus: 'Contre',
    method: 'Uniquement les buts et arrêts sur les tirs des coéquipiers servis par Yamal. Les contres et les sauvetages sur la ligne sont exclus. Si la fiche du tir ne cite pas le gardien, deux sources confirment qu’il a joué tout le match.',
    none: 'Aucun tir cadré avec gardien identifié pour ces filtres.', missing: 'Tirs cadrés sans gardien identifié',
  },
  pt: {
    keepers: 'Goleiros', saves: 'Defesas', goals: 'Gols', matches: 'Jogos', all: 'Todos os goleiros',
    count: 'No alvo', goal: 'Colocação dos chutes', facing: 'Visão do finalizador', approximate: 'As posições do 365Scores são aproximadas.',
    direct: 'Registro do chute', lineup: 'Jogo completo', versus: 'Contra',
    method: 'Só gols e defesas em chutes de companheiros após passes de Yamal. Bloqueios e cortes em cima da linha não contam. Se o registro do chute não indicar o goleiro, duas fontes confirmam que ele jogou a partida inteira.',
    none: 'Nenhum chute no alvo com goleiro identificado para estes filtros.', missing: 'Chutes no alvo sem goleiro identificado',
  },
  ca: {
    keepers: 'Porters', saves: 'Aturades', goals: 'Gols', matches: 'Partits', all: 'Tots els porters',
    count: 'A porteria', goal: 'Col·locació dels xuts', facing: 'Vista del xutador', approximate: 'Les posicions de 365Scores són aproximades.',
    direct: 'Registre del xut', lineup: 'Partit complet', versus: 'Contra',
    method: 'Només gols i aturades en xuts de companys a passada de Yamal. S’exclouen els bloquejos i les pilotes tretes sobre la línia. Si el registre del xut no indica el porter, dues fonts confirmen que va jugar tot el partit.',
    none: 'No hi ha xuts a porteria amb porter identificat per a aquests filtres.', missing: 'Xuts a porteria sense porter identificat',
  },
} satisfies Record<SiteLanguage, typeof en>;
