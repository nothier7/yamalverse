import type { ComboReport } from '../../lib/goalCombinations';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { context } from '../../shooting/labels';
import { copy } from '../labels';

export const names = {
  en: {
    title: 'Lamine Yamal’s goal partnerships', both: 'Both ways', unknown: 'No provider listed',
    all: 'All teammates', more: 'More teammates', covered: 'Matches reviewed', score: 'Score after Yamal’s goal, his team first.',
    missing: 'No goal reports available.', disputed: 'Sources differ', photos: 'Photo credits', total: 'Total', latest: 'Latest',
    note: 'From Yamal: ESPN scorers checked against his Opta-definition assists. To Yamal: FotMob credits. A missing name doesn’t necessarily mean an unassisted goal.',
  },
  es: {
    title: 'Socios de gol de Lamine Yamal', both: 'Ambos', unknown: 'Sin asistente registrado',
    all: 'Todos los compañeros', more: 'Más compañeros', covered: 'Partidos revisados', score: 'Marcador tras el gol de Yamal, su equipo primero.',
    missing: 'Sin datos de goles.', disputed: 'Fuentes en desacuerdo', photos: 'Créditos de las fotos', total: 'Total', latest: 'Últimos',
    note: 'De Yamal: goleadores de ESPN contrastados con sus asistencias según la definición de Opta. A Yamal: asistencias según FotMob. Un nombre ausente no implica que el gol fuera sin asistencia.',
  },
  fr: {
    title: 'Les duos de Lamine Yamal devant le but', both: 'Les deux', unknown: 'Passeur non renseigné',
    all: 'Tous les coéquipiers', more: 'Autres coéquipiers', covered: 'Matchs analysés', score: 'Score après le but de Yamal, son équipe en premier.',
    missing: 'Données indisponibles.', disputed: 'Sources divergentes', photos: 'Crédits photos', total: 'Total', latest: 'Derniers',
    note: 'De Yamal : buteurs ESPN vérifiés avec ses passes décisives selon la définition Opta. Vers Yamal : passes décisives selon FotMob. Un nom absent ne signifie pas forcément un but sans passe décisive.',
  },
  pt: {
    title: 'Duplas de gol de Lamine Yamal', both: 'Ambos', unknown: 'Sem nome registrado',
    all: 'Todos os parceiros', more: 'Outros parceiros', covered: 'Jogos analisados', score: 'Placar após o gol de Yamal, com seu time primeiro.',
    missing: 'Dados indisponíveis.', disputed: 'Fontes divergem', photos: 'Créditos das fotos', total: 'Total', latest: 'Últimos',
    note: 'De Yamal: artilheiros da ESPN conferidos com suas assistências pela definição da Opta. Para Yamal: assistências segundo o FotMob. Um nome ausente não significa que o gol foi sem assistência.',
  },
  ca: {
    title: 'Socis de gol de Lamine Yamal', both: 'Tots dos', unknown: 'Sense assistent registrat',
    all: 'Tots els companys', more: 'Més companys', covered: 'Partits revisats', score: 'Marcador després del gol de Yamal, amb el seu equip primer.',
    missing: 'Dades no disponibles.', disputed: 'Fonts discrepants', photos: 'Crèdits de les fotos', total: 'Total', latest: 'Últims',
    note: 'De Yamal: golejadors d’ESPN contrastats amb les seves assistències segons la definició d’Opta. A Yamal: assistències segons FotMob. Que falti el nom no implica que el gol fos sense assistència.',
  },
};

const contexts = [
  ['goal-mouth-scramble','Goal-mouth scramble','Rebote en el área','Cafouillage','Confusão na área','Rebot a l’àrea'],
  ['ball-recovery','Ball recovery','Recuperación','Récupération','Recuperação','Recuperació'],
  ['loose-ball','Loose ball','Balón suelto','Ballon libre','Bola solta','Pilota solta'],
  ['set-piece-second-ball','Second ball','Segunda jugada','Second ballon','Segunda bola','Segona jugada'],
  ['set-piece-sequence','Set piece','Balón parado','Coup de pied arrêté','Bola parada','Pilota aturada'],
  ['solo-run','Solo run','Jugada individual','Action individuelle','Jogada individual','Jugada individual'],
  ['penalty','Penalty','Penalti','Penalty','Pênalti','Penal'],
  ['keeper-challenge','Keeper challenge','Duelo con el portero','Duel avec le gardien','Duelo com o goleiro','Duel amb el porter'],
  ['direct-free-kick','Direct free kick','Falta directa','Coup franc direct','Falta direta','Falta directa'],
  ['defensive-error','Defensive error','Error defensivo','Erreur défensive','Erro defensivo','Error defensiu'],
];
export function situation(key: string | undefined, locale: SiteLanguage) {
  return contexts.find(c => c[0] === key)?.[{ en:1, es:2, fr:3, pt:4, ca:5 }[locale]] ?? names[locale].unknown;
}

export function directionLabels(locale: SiteLanguage) {
  return { both: names[locale].both, 'from-yamal': copy[locale].sent, 'to-yamal': copy[locale].received };
}

export function heading(report: ComboReport, locale: SiteLanguage) {
  const { selected, filters: { direction, partner } } = report;
  if (!selected) return partner ? names[locale].unknown : names[locale].title;
  return direction === 'to-yamal' ? selected.name + ' → Lamine Yamal' :
    'Lamine Yamal ' + (direction === 'both' ? '↔' : '→') + ' ' + selected.name;
}

export function summary(report: ComboReport, locale: SiteLanguage) {
  const { selected, filters: { direction, partner } } = report;
  if (partner === 'none') return String(report.unknown);
  const c = copy[locale];
  return [direction !== 'to-yamal' && c.sent + ': ' + (selected?.sent ?? report.sent),
    direction !== 'from-yamal' && c.received + ': ' + (selected?.received ?? report.credited)].filter(Boolean).join(' · ');
}

export function description(report: ComboReport, locale: SiteLanguage) {
  return [heading(report, locale), context(report, locale), summary(report, locale)].join(' · ');
}
