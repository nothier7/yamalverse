import { storySlugs } from './comparisonStorySlugs.ts';
import { keeperSuffix } from './goalkeeperProfiles.ts';

export const extraLanguages = ['fr', 'pt', 'ca'] as const;
export type ExtraLanguage = typeof extraLanguages[number];

function sharedSlug(slug: string) {
  return { fr: '/fr/' + slug, pt: '/pt/' + slug, ca: '/ca/' + slug };
}

export const extraRoutes = {
  '/': { fr: '/fr', pt: '/pt', ca: '/ca' },
  '/calendar': { fr: '/fr/calendrier', pt: '/pt/calendario', ca: '/ca/calendari' },
  '/matchday': { fr: '/fr/jour-de-match', pt: '/pt/dia-de-jogo', ca: '/ca/dia-de-partit' },
  '/stat-cards': { fr: '/fr/cartes', pt: '/pt/cartoes', ca: '/ca/targetes' },
  '/matches': { fr: '/fr/matchs', pt: '/pt/jogos', ca: '/ca/partits' },
  '/defense': { fr: '/fr/defense', pt: '/pt/defesa', ca: '/ca/defensa' },
  '/passing': { fr: '/fr/passes', pt: '/pt/passes', ca: '/ca/passades' },
  '/speed': { fr: '/fr/vitesse', pt: '/pt/velocidade', ca: '/ca/velocitat' },
  '/pitch-maps': { fr: '/fr/cartes-du-terrain', pt: '/pt/mapas-de-campo', ca: '/ca/mapes-de-camp' },
  '/movement': { fr: '/fr/deplacements', pt: '/pt/movimento', ca: '/ca/moviment' },
  '/availability': { fr: '/fr/disponibilite', pt: '/pt/disponibilidade', ca: '/ca/disponibilitat' },
  '/chemistry': { fr: '/fr/affinites', pt: '/pt/quimica', ca: '/ca/quimica' },
  '/teammates': { fr: '/fr/coequipiers', pt: '/pt/companheiros', ca: '/ca/companys' },
  '/attacking-threat': { fr: '/fr/menace-offensive', pt: '/pt/ameaca-ofensiva', ca: '/ca/amenaca-ofensiva' },
  '/finishing': { fr: '/fr/finition', pt: '/pt/finalizacao', ca: '/ca/definicio' },
  '/playmaking': { fr: '/fr/creation', pt: '/pt/criacao', ca: '/ca/creacio' },
  '/chance-creation': { fr: '/fr/creation-occasions', pt: '/pt/criacao-de-chances', ca: '/ca/creacio-docasions' },
  '/shooting/xg-xa': { fr: '/fr/tirs/xg-xa', pt: '/pt/finalizacoes/xg-xa', ca: '/ca/xuts/xg-xa' },
  '/shooting/shot-map': { fr: '/fr/tirs/carte', pt: '/pt/finalizacoes/mapa', ca: '/ca/xuts/mapa' },
  '/shooting/goalkeepers': { fr: '/fr/tirs/gardiens', pt: '/pt/finalizacoes/goleiros', ca: '/ca/xuts/porters' },
  '/chemistry/goal-combinations': { fr: '/fr/affinites/passeurs', pt: '/pt/quimica/duplas-de-gol', ca: '/ca/quimica/combinacions-de-gol' },
  '/shooting/evolution': { fr: '/fr/tirs/evolution', pt: '/pt/finalizacoes/evolucao', ca: '/ca/xuts/evolucio' },
  '/passing/line-breaking': { fr: '/fr/passes/lignes-cassees', pt: '/pt/passes/quebra-de-linhas', ca: '/ca/passades/trencar-linies' },
  '/shooting': { fr: '/fr/tirs', pt: '/pt/finalizacoes', ca: '/ca/xuts' },
  '/fouls-drawn': { fr: '/fr/fautes-subies', pt: '/pt/faltas-sofridas', ca: '/ca/faltes-rebudes' },
  '/dribbles': { fr: '/fr/dribbles', pt: '/pt/dribles', ca: '/ca/regats' },
  '/coverage': { fr: '/fr/couverture', pt: '/pt/cobertura', ca: '/ca/cobertura' },
  '/stats': { fr: '/fr/statistiques', pt: '/pt/estatisticas', ca: '/ca/estadistiques' },
  '/on-off': { fr: '/fr/sur-le-terrain', pt: '/pt/em-campo', ca: '/ca/al-camp' },
  '/big-games/clutch': { fr: '/fr/grands-matchs/decisif', pt: '/pt/grandes-jogos/decisivo', ca: '/ca/grans-partits/decisiu' },
  '/big-games': { fr: '/fr/grands-matchs', pt: '/pt/grandes-jogos', ca: '/ca/grans-partits' },
  '/top-right-lamine': sharedSlug('top-right-lamine'),
  '/yamal-vs-messi': sharedSlug('yamal-vs-messi'),
  '/yamal-vs-ronaldo': sharedSlug('yamal-vs-ronaldo'),
  '/yamal-vs-messi-vs-ronaldo': sharedSlug('yamal-vs-messi-vs-ronaldo'),
} satisfies Record<string, Record<ExtraLanguage, string>>;

function translate(path: string, lang: ExtraLanguage, reverse: boolean) {
  for (const [en, localized] of Object.entries(extraRoutes)) {
    const from = reverse ? localized[lang] : en;
    const to = reverse ? en : localized[lang];
    if (!path.startsWith(from)) continue;
    const suffix = path.slice(from.length);
    if (en === '/shooting/goalkeepers' && keeperSuffix(suffix)) return to + suffix;
    if (en === '/yamal-vs-messi-vs-ronaldo' && storySlugs.some(slug => '/' + slug === suffix)) return to + suffix;
    if (!suffix || (en === '/calendar' && /^\/[1-9]\d{0,9}$/.test(suffix)) ||
      (en === '/matches' && /^(?:\/[1-9]\d*|\?page=[1-9]\d*)$/.test(suffix))) return to + suffix;
  }
  return null;
}

export function extraPath(english: string, lang: ExtraLanguage) {
  return translate(english, lang, false);
}

export function fromExtra(path: string) {
  for (const lang of extraLanguages) {
    const english = translate(path, lang, true);
    if (english) return english;
  }
  return null;
}
