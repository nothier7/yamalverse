import type { SiteLanguage } from '../lib/siteLanguages';

const en = {
  assists: 'Assists', recipients: 'Scorers', rank: 'Rank', share: 'Share of assists',
  mixed: 'Both teams', network: 'Assist network', connections: 'Links shown',
};

export const networkLabels = {
  en,
  es: {
    assists: 'Asistencias', recipients: 'Goleadores', rank: 'Puesto', share: '% de asistencias',
    mixed: 'Ambos equipos', network: 'Red de asistencias', connections: 'Conexiones visibles',
  },
  fr: {
    assists: 'Passes décisives', recipients: 'Buteurs', rank: 'Rang', share: 'Part des passes décisives',
    mixed: 'Les deux équipes', network: 'Réseau de passes décisives', connections: 'Liens affichés',
  },
  pt: {
    assists: 'Assistências', recipients: 'Goleadores', rank: 'Posição', share: '% de assistências',
    mixed: 'Ambas as equipes', network: 'Rede de assistências', connections: 'Conexões visíveis',
  },
  ca: {
    assists: 'Assistències', recipients: 'Golejadors', rank: 'Posició', share: '% d’assistències',
    mixed: 'Tots dos equips', network: 'Xarxa d’assistències', connections: 'Connexions visibles',
  },
} satisfies Record<SiteLanguage, typeof en>;

export const networkColors = { club: '#5eead4', spain: '#ffbc72', mixed: '#b9a4ff' };

export function connectionColor({ club, spain }: { club: number; spain: number }) {
  return networkColors[club && spain ? 'mixed' : club ? 'club' : 'spain'];
}
