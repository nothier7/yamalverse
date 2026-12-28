import { extraRoutes, type ExtraLanguage } from './extraRoutes.ts';

const names = {
  fr: { stats: 'Analyses', big: 'Grands matchs', chart: 'Lamine en haut à droite', trio: 'Yamal, Messi et CR7' },
  pt: { stats: 'Análises', big: 'Grandes jogos', chart: 'Lamine no canto superior direito', trio: 'Yamal, Messi e CR7' },
  ca: { stats: 'Anàlisi', big: 'Grans partits', chart: 'Lamine a dalt a la dreta', trio: 'Yamal, Messi i CR7' },
};

export const analysis = {
  chances: { path: '/chance-creation', en: 'Chances by teammate', es: 'Ocasiones por compañero', fr: 'Occasions par coéquipier', pt: 'Chances por companheiro', ca: 'Ocasions per company' },
  onOff: { path: '/on-off', en: 'On & off the pitch', es: 'Dentro y fuera del campo', fr: 'Avec et sans Yamal', pt: 'Com e sem Yamal', ca: 'Amb i sense Yamal' },
  clutch: { path: '/big-games/clutch', en: 'Clutch performance', es: 'Momentos decisivos', fr: 'Moments décisifs', pt: 'Momentos decisivos', ca: 'Moments decisius' },
  chemistry: { path: '/chemistry', en: 'Chemistry', es: 'Química', fr: 'Affinités', pt: 'Química', ca: 'Química' },
  teammates: { path: '/teammates', en: 'Teammates', es: 'Compañeros', fr: 'Coéquipiers', pt: 'Companheiros', ca: 'Companys' },
  threat: { path: '/attacking-threat', en: 'Attacking threat', es: 'Amenaza ofensiva', fr: 'Menace offensive', pt: 'Ameaça ofensiva', ca: 'Amenaça ofensiva' },
  finishing: { path: '/finishing', en: 'Finishing', es: 'Definición', fr: 'Finition', pt: 'Finalização', ca: 'Definició' },
  map: { path: '/shooting/shot-map', en: 'Shot map', es: 'Mapa de remates', fr: 'Carte des tirs', pt: 'Mapa de chutes', ca: 'Mapa de xuts' },
  keepers: { path: '/shooting/goalkeepers', en: 'Goalkeeper battles', es: 'Duelos con porteros', fr: 'Duels face aux gardiens', pt: 'Duelos com goleiros', ca: 'Duels amb porters' },
  pairs: { path: '/chemistry/goal-combinations', en: 'Goal partnerships', es: 'Socios de gol', fr: 'Duos devant le but', pt: 'Duplas de gol', ca: 'Socis de gol' },
  evolution: { path: '/shooting/evolution', en: 'Shot evolution', es: 'Evolución del remate', fr: 'Évolution des tirs', pt: 'Evolução dos chutes', ca: 'Evolució dels xuts' },
  lines: { path: '/passing/line-breaking', en: 'Line-breaking passes', es: 'Pases que rompen líneas', fr: 'Passes qui cassent les lignes', pt: 'Passes que quebram linhas', ca: 'Passades que trenquen línies' },
} as const;

const reports = [
  { path: '/calendar', fr: 'Calendrier', pt: 'Calendário', ca: 'Calendari' },
  { path: '/stat-cards', fr: 'Cartes de stats', pt: 'Cartões de estatísticas', ca: 'Targetes de dades' },
  { path: '/passing', fr: 'Passes', pt: 'Passes', ca: 'Passades' },
  { path: '/speed', fr: 'Vitesse et distance', pt: 'Velocidade e distância', ca: 'Velocitat i distància' },
  { path: '/pitch-maps', fr: 'Cartes du terrain', pt: 'Mapas de campo', ca: 'Mapes de camp' },
  { path: '/movement', fr: 'Sans ballon', pt: 'Sem a bola', ca: 'Sense pilota' },
  { path: '/availability', fr: 'Disponibilité', pt: 'Disponibilidade', ca: 'Disponibilitat' },
  analysis.clutch,
  analysis.onOff,
  analysis.chemistry,
  analysis.teammates,
  analysis.threat,
  analysis.finishing,
  analysis.map,
  analysis.keepers,
  analysis.pairs,
  analysis.chances,
  analysis.evolution,
  analysis.lines,
  { path: '/playmaking', fr: 'Création de jeu', pt: 'Criação de jogadas', ca: 'Creació de joc' },
  { path: '/shooting', fr: 'Tirs', pt: 'Finalizações', ca: 'Xuts' },
  { path: '/shooting/xg-xa', fr: 'xG et xA', pt: 'xG e xA', ca: 'xG i xA' },
  { path: '/fouls-drawn', fr: 'Fautes subies', pt: 'Faltas sofridas', ca: 'Faltes rebudes' },
  { path: '/dribbles', fr: 'Dribbles', pt: 'Dribles', ca: 'Regats' },
  { path: '/coverage', fr: 'Couverture des données', pt: 'Cobertura dos dados', ca: 'Cobertura de dades' },
] as const;

export function reportLinks(lang: ExtraLanguage) {
  const text = names[lang];
  return {
    label: text.stats,
    items: [
      { label: text.big, href: extraRoutes['/big-games'][lang] },
      ...reports.map(report => ({ label: report[lang], href: extraRoutes[report.path][lang] })),
      { label: text.chart, href: extraRoutes['/top-right-lamine'][lang] },
      { label: text.trio, href: extraRoutes['/yamal-vs-messi-vs-ronaldo'][lang] },
      { label: 'Yamal vs Messi', href: extraRoutes['/yamal-vs-messi'][lang] },
      { label: 'Yamal vs Ronaldo', href: extraRoutes['/yamal-vs-ronaldo'][lang] },
    ],
  };
}
