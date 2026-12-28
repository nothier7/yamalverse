import type { SiteLanguage } from '../lib/siteLanguages';

const en = {
  all: 'All', mapped: 'On the map', missing: 'No location', none: 'No verified shot locations.',
  tip: 'Select a shot. Tap again to cycle through overlapping shots.',
  shot: 'Shot', previous: 'Previous shot', next: 'Next shot', pass: 'Pass', missed: 'Missed',
};

export const recipientMapLabels = {
  en,
  es: {
    all: 'Todos', mapped: 'En el mapa', missing: 'Sin ubicación', none: 'No hay ubicaciones de remate verificadas.',
    tip: 'Elige un remate. Toca de nuevo para ver los remates superpuestos.',
    shot: 'Remate', previous: 'Remate anterior', next: 'Remate siguiente', pass: 'Pase', missed: 'Fallado',
  },
  fr: {
    all: 'Tous', mapped: 'Sur la carte', missing: 'Sans position', none: 'Aucune position de tir vérifiée.',
    tip: 'Sélectionnez un tir. Touchez à nouveau pour parcourir les tirs qui se superposent.',
    shot: 'Tir', previous: 'Tir précédent', next: 'Tir suivant', pass: 'Passe', missed: 'Raté',
  },
  pt: {
    all: 'Todos', mapped: 'No mapa', missing: 'Sem posição', none: 'Nenhuma posição de chute verificada.',
    tip: 'Selecione um chute. Toque de novo para ver os chutes sobrepostos.',
    shot: 'Chute', previous: 'Chute anterior', next: 'Próximo chute', pass: 'Passe', missed: 'Errado',
  },
  ca: {
    all: 'Tots', mapped: 'Al mapa', missing: 'Sense ubicació', none: 'No hi ha posicions de xut verificades.',
    tip: 'Tria un xut. Torna a tocar per veure els xuts superposats.',
    shot: 'Xut', previous: 'Xut anterior', next: 'Xut següent', pass: 'Passada', missed: 'Fallat',
  },
} satisfies Record<SiteLanguage, typeof en>;
