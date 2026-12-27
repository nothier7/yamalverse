import type { KeeperReport } from '../../lib/goalkeepers';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { context, labels } from '../labels';

export const names = {
  en: {
    profiles: 'Head-to-head records · All competitions',
    title: 'Goalkeeper battles', all: 'All goalkeepers', keeper: 'Goalkeeper', saves: 'Saves',
    duels: 'Duels', missing: 'No verified duels for this selection.', omitted: 'Goals without coordinates',
    log: 'Shot by shot', lineup: 'Lineup', event: 'Shot record', identified: 'Identified',
    note: 'Each duel is a goal or a mapped shot on target saved by the keeper. Blocks, goal-line clearances and shootouts are excluded. When the shot record omits the keeper, we check the full-match starter. Goals without coordinates count in the totals only.',
  },
  es: {
    profiles: 'Cara a cara · Todas las competiciones',
    title: 'Duelos con porteros', all: 'Todos los porteros', keeper: 'Portero', saves: 'Paradas',
    duels: 'Duelos', missing: 'No hay duelos verificados en esta selección.', omitted: 'Goles sin coordenadas',
    log: 'Remate a remate', lineup: 'Alineación', event: 'Remate', identified: 'Identificados',
    note: 'Cada duelo es un gol o un remate a puerta registrado en el mapa y detenido por el portero. Se excluyen bloqueos, despejes en la línea y tandas de penaltis. Si falta el nombre, comprobamos que el titular jugó todo el partido. Los goles sin coordenadas solo cuentan en los totales.',
  },
  fr: {
    profiles: 'Face-à-face · Toutes les compétitions',
    title: 'Duels avec les gardiens', all: 'Tous les gardiens', keeper: 'Gardien', saves: 'Arrêts',
    duels: 'Duels', missing: 'Aucun duel vérifié pour cette sélection.', omitted: 'Buts sans coordonnées',
    log: 'Tir par tir', lineup: 'Composition', event: 'Tir', identified: 'Identifiés',
    note: 'Chaque duel est un but ou un tir cadré cartographié arrêté par le gardien. Tirs contrés, sauvetages sur la ligne et séances de tirs au but sont exclus. Si le nom manque, on vérifie que le titulaire a joué tout le match. Les buts sans coordonnées ne figurent que dans les totaux.',
  },
  pt: {
    profiles: 'Confrontos diretos · Todas as competições',
    title: 'Duelos com goleiros', all: 'Todos os goleiros', keeper: 'Goleiro', saves: 'Defesas',
    duels: 'Duelos', missing: 'Nenhum duelo verificado nesta seleção.', omitted: 'Gols sem coordenadas',
    log: 'Chute a chute', lineup: 'Escalação', event: 'Chute', identified: 'Identificados',
    note: 'Cada duelo é um gol ou um chute no alvo mapeado e defendido pelo goleiro. Excluímos bloqueios, cortes na linha e disputas por pênaltis. Se o nome não consta no lance, verificamos se o titular jogou a partida inteira. Gols sem coordenadas entram apenas nos totais.',
  },
  ca: {
    profiles: 'Cara a cara · Totes les competicions',
    title: 'Duels amb porters', all: 'Tots els porters', keeper: 'Porter', saves: 'Aturades',
    duels: 'Duels', missing: 'No hi ha duels verificats en aquesta selecció.', omitted: 'Gols sense coordenades',
    log: 'Xut a xut', lineup: 'Alineació', event: 'Xut', identified: 'Identificats',
    note: 'Cada duel és un gol o un xut a porteria registrat al mapa i aturat pel porter. Excloem bloquejos, refusos sobre la línia i tandes de penals. Si falta el nom, comprovem que el titular va jugar tot el partit. Els gols sense coordenades només compten als totals.',
  },
};

export function description(r: KeeperReport, locale: SiteLanguage) {
  const t = names[locale];
  return ['Lamine Yamal', r.selected ? 'vs ' + r.selected.name : t.title, context(r, locale),
    r.summary.total ? labels[locale].goals + ': ' + r.summary.goals + ' · ' + t.saves + ': ' + r.summary.saves : t.missing,
  ].join(' · ');
}
