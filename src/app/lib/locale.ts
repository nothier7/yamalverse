import { SITE_ORIGIN } from './siteOrigin.ts';
import { dateFormatter } from './dateFormatter.ts';
import { storySlugs } from './comparisonStorySlugs.ts';
import { keeperSuffix } from './goalkeeperProfiles.ts';
import { extraLanguages, extraPath, fromExtra } from './extraRoutes.ts';
import type { RecordPage } from './competitionRecords';

export type Locale = 'en' | 'es';

const recordSlugs = {
  'finals': 'finales',
  'knockouts': 'eliminatorias',
  'champions-league': 'champions-league',
  'la-liga': 'la-liga',
  'copa-del-rey': 'copa-del-rey',
  'spanish-super-cup': 'supercopa-de-espana',
  'world-cup': 'mundial',
  'euros': 'eurocopa',
  'nations-league': 'liga-de-naciones',
} satisfies Record<RecordPage['slug'], string>;

const routes = new Map([
  ['/', '/es'],
  ['/matches', '/es/partidos'],
  ['/calendar', '/es/calendario'],
  ['/matchday', '/es/dia-de-partido'],
  ['/stat-cards', '/es/tarjetas'],
  ['/methodology', '/es/metodologia'],
  ['/seasons', '/es/temporadas'],
  ['/opponents', '/es/rivales'],
  ['/opponents/compare', '/es/rivales/comparar'],
  ['/opponents/real-madrid', '/es/rivales/real-madrid'],
  ['/opponents/atletico-madrid', '/es/rivales/atletico-madrid'],
  ['/opponents/psg', '/es/rivales/psg'],
  ['/opponents/bayern-munich', '/es/rivales/bayern-munich'],
  ['/opponents/athletic-club', '/es/rivales/athletic-club'],
  ['/opponents/real-betis', '/es/rivales/real-betis'],
  ['/opponents/villarreal', '/es/rivales/villarreal'],
  ['/opponents/france', '/es/rivales/francia'],
  ['/competitions', '/es/competiciones'],
  ['/honours', '/es/palmares'],
  ['/on-off', '/es/en-el-campo'],
  ['/stats', '/es/estadisticas'],
  ['/big-games/clutch', '/es/grandes-partidos/decisivo'],
  ['/big-games', '/es/grandes-partidos'],
  ['/top-right-lamine', '/es/top-right-lamine'],
  ['/playmaking', '/es/creacion-de-juego'],
  ['/chance-creation', '/es/creacion-de-ocasiones'],
  ['/passing', '/es/pases'],
  ['/speed', '/es/velocidad'],
  ['/pitch-maps', '/es/mapas-de-campo'],
  ['/movement', '/es/movimiento'],
  ['/availability', '/es/disponibilidad'],
  ['/chemistry', '/es/quimica'],
  ['/teammates', '/es/companeros'],
  ['/attacking-threat', '/es/amenaza-ofensiva'],
  ['/finishing', '/es/definicion'],
  ['/dribbles', '/es/regates'],
  ['/coverage', '/es/cobertura'],
  ['/defense', '/es/defensa'],
  ['/shooting', '/es/remates'],
  ['/shooting/xg-xa', '/es/remates/xg-xa'],
  ['/shooting/shot-map', '/es/remates/mapa'],
  ['/shooting/goalkeepers', '/es/remates/porteros'],
  ['/chemistry/goal-combinations', '/es/quimica/combinaciones-de-gol'],
  ['/shooting/evolution', '/es/remates/evolucion'],
  ['/passing/line-breaking', '/es/pases/romper-lineas'],
  ['/fouls-drawn', '/es/faltas-recibidas'],
  ['/yamal-vs-messi', '/es/yamal-vs-messi'],
  ['/yamal-vs-ronaldo', '/es/yamal-vs-ronaldo'],
  ['/yamal-vs-messi-vs-ronaldo', '/es/yamal-vs-messi-vs-ronaldo'],
]);

const viewKeys = new Map([
  ['/calendar', ['year', 'team', 'stat']],
  ['/stat-cards', ['match', 'format', 'style', 'stats']],
  ['/matches', ['team', 'competition', 'season', 'year', 'q', 'result', 'top', 'rating', 'minutes', 'goals', 'assists', 'dribbles', 'page']],
  ['/on-off', ['team', 'period', 'competition', 'role', 'entry']],
  ['/big-games/clutch', ['team', 'period', 'competition', 'state', 'type', 'late']],
  ['/big-games', ['team', 'period', 'q', 'round', 'top', 'view', 'page', 'season', 'against', 'sample']],
  ['/top-right-lamine', ['season', 'chart', 'pair', 'league', 'minutes', 'group', 'mode', 'pin']],
  ['/playmaking', ['team', 'period', 'stat', 'top', 'mode']],
  ['/chance-creation', ['view', 'team', 'period', 'competition', 'sort', 'player', 'keeper', 'minimum', 'pass', 'finish']],
  ['/dribbles', ['team', 'competition', 'season', 'year', 'page']],
  ['/coverage', ['team', 'period', 'competition']],
  ['/passing', ['team', 'period', 'competition', 'source']],
  ['/speed', ['source', 'competition', 'metric', 'period']],
  ['/pitch-maps', ['competition', 'period', 'fixture', 'metric']],
  ['/movement', ['fixture']],
  ['/availability', ['team', 'season', 'view']],
  ['/chemistry', ['competition', 'period', 'fixture', 'partner', 'direction']],
  ['/teammates', ['view', 'team', 'period', 'competition', 'partner']],
  ['/attacking-threat', ['team', 'season', 'metric', 'window']],
  ['/finishing', ['team', 'season', 'window']],
  ['/defense', ['team', 'period', 'competition', 'stat', 'mode']],
  ['/shooting/xg-xa', ['team', 'period', 'competition', 'stat']],
  ['/shooting/shot-map', ['team', 'period', 'competition', 'fixture', 'view', 'part', 'goals', 'provider']],
  ['/shooting/goalkeepers', ['team', 'period', 'competition', 'keeper']],
  ['/chemistry/goal-combinations', ['team', 'period', 'competition', 'partner', 'direction']],
  ['/shooting/evolution', ['team', 'from', 'to']],
  ['/passing/line-breaking', ['team', 'period', 'competition', 'fixture']],
  ['/shooting', ['team', 'period', 'competition', 'stat']],
  ['/fouls-drawn', ['view', 'team', 'period', 'competition', 'min', 'opponent', 'zone', 'card']],
  ['/yamal-vs-messi', ['mode', 'team', 'stat', 'at']],
  ['/yamal-vs-ronaldo', ['mode', 'team', 'stat', 'at']],
  ['/yamal-vs-messi-vs-ronaldo', ['mode', 'team', 'stat', 'at']],
  ['/opponents/real-madrid', ['stage']],
  ['/opponents/compare', ['team', 'left', 'right', 'season', 'year', 'stage']],
]);

for (const [en, es] of Object.entries(recordSlugs)) {
  routes.set('/' + en, '/es/' + es);
  const keys = ['world-cup', 'champions-league', 'euros'].includes(en)
    ? ['split', 'group', 'fixture', 'metric'] : ['split', 'group'];
  if (en === 'world-cup') keys.push('compare');
  viewKeys.set('/' + en, keys);
}

function translatePath(path: string, target: Locale) {
  for (const [en, es] of routes) {
    const [source, destination] = target === 'es' ? [en, es] : [es, en];
    if (!path.startsWith(source)) continue;
    const rest = path.slice(source.length);
    if (en === '/shooting/goalkeepers' && keeperSuffix(rest)) return destination + rest;
    if (en === '/yamal-vs-messi-vs-ronaldo' && storySlugs.some(slug => '/' + slug === rest)) return destination + rest;
    if (!rest || (rest.startsWith('?') && viewKeys.has(en)) ||
      (en === '/calendar' && /^\/[1-9]\d{0,9}$/.test(rest)) ||
      (en === '/matches' && /^\/[1-9]\d*$/.test(rest)) ||
      (en === '/seasons' && /^\/(?:spain-\d{4}|\d{4}-\d{2})$/.test(rest))) return destination + rest;
  }
  return null;
}

export function spanishPath(english: string) {
  return translatePath(english, 'es');
}

export function englishPath(spanish: string) {
  return translatePath(spanish, 'en');
}

export function viewParameters(target: string) {
  return viewKeys.get(englishPath(target) ?? fromExtra(target) ?? target);
}

export function languageHref(target: string, search: Pick<URLSearchParams, 'getAll'>) {
  const query = new URLSearchParams();
  for (const key of viewParameters(target) ?? []) {
    const values = search.getAll(key);
    if (values.length === 1 && values[0]) query.set(key, values[0]);
  }
  return query.size ? target + '?' + query : target;
}

export function localeAlternates(english: string, lang: Locale) {
  const spanish = spanishPath(english);
  if (!spanish) throw new Error('Unknown translation for ' + english);
  const en = SITE_ORIGIN + english;
  const extra: Record<string, string> = {};
  for (const lang of extraLanguages) {
    const path = extraPath(english, lang);
    if (path) extra[lang === 'pt' ? 'pt-BR' : lang] = SITE_ORIGIN + path;
  }
  return {
    canonical: lang === 'es' ? spanish : english,
    languages: { en, es: SITE_ORIGIN + spanish, ...extra, 'x-default': en },
  };
}

const dates = {
  short: dateFormatter('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  full: dateFormatter('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
};

export function dateEs(iso: string, style: keyof typeof dates = 'short') {
  const date = new Date(iso);
  return Number.isFinite(+date) ? dates[style](date) : '–';
}

const teams = new Map(Object.entries({
  Spain: 'España', Belgium: 'Bélgica', Brazil: 'Brasil', 'Cape Verde': 'Cabo Verde',
  Croatia: 'Croacia', Cyprus: 'Chipre', Czechia: 'Chequia', Denmark: 'Dinamarca',
  Egypt: 'Egipto', England: 'Inglaterra', France: 'Francia', Germany: 'Alemania',
  Iraq: 'Irak', Norway: 'Noruega', Peru: 'Perú', Scotland: 'Escocia',
  Italy: 'Italia', Netherlands: 'Países Bajos', 'Northern Ireland': 'Irlanda del Norte',
  'Saudi Arabia': 'Arabia Saudí', Switzerland: 'Suiza', Turkey: 'Turquía',
  Almeria: 'Almería', Antwerp: 'Amberes', 'Atletico Madrid': 'Atlético de Madrid',
  'Atlético Madrid': 'Atlético de Madrid', 'Bayern Munich': 'Bayern de Múnich',
  Betis: 'Real Betis', Cadiz: 'Cádiz', 'Celta Vigo': 'Celta de Vigo', 'Club Brugge': 'Brujas',
  'Deportivo Alaves': 'Deportivo Alavés', 'Deportivo Coruna': 'Deportivo de La Coruña',
  'FC Copenhagen': 'Copenhague', Leganes: 'Leganés', Monaco: 'Mónaco', Napoli: 'Nápoles',
  'Paris S-G': 'PSG', Porto: 'Oporto', 'R. Racing Club': 'Racing de Santander',
  'Red Star': 'Estrella Roja', Shaktar: 'Shakhtar Donetsk',
}));

export function teamEs(name: string | null) {
  return name ? teams.get(name) ?? name : '–';
}

const competitions = new Map(Object.entries({
  'FIFA World Cup': 'Mundial', 'Supercopa de Espana': 'Supercopa de España',
  'Spanish Super Cup': 'Supercopa de España', 'Champions Lg': 'Liga de Campeones',
  Friendly: 'Amistoso', 'Friendlies (M)': 'Amistoso', WCQ: 'Clasificación para el Mundial',
  'UEFA Euro Qualifying': 'Clasificación para la Eurocopa',
  'UEFA Euro': 'Eurocopa', 'UEFA EURO': 'Eurocopa', 'UEFA Nations League': 'Liga de Naciones',
}));

export function competitionEs(name: string | null) {
  return name ? competitions.get(name) ?? name : '–';
}

const rounds = new Map(Object.entries({
  'group stage': 'Fase de grupos', 'league phase': 'Fase de liga', 'league a': 'Liga A',
  'first round': 'Primera ronda', 'second round': 'Segunda ronda', 'round of 32': 'Dieciseisavos de final',
  'third round': 'Tercera ronda', 'fourth round': 'Cuarta ronda', 'fifth round': 'Quinta ronda',
  'sixth round': 'Sexta ronda', 'round of 64': 'Treintaidosavos de final',
  'round of 128': 'Ronda de 128', 'play-off': 'Repesca',
  'knockout round': 'Eliminatoria', 'first knockout round': 'Primera eliminatoria',
  'second knockout round': 'Segunda eliminatoria',
  'round of 16': 'Octavos de final', 'quarter-final': 'Cuartos de final', 'semi-final': 'Semifinal',
  'friendlies (m)': 'Amistoso', friendly: 'Amistoso', final: 'Final',
}));

export function roundEs(name: string | null) {
  if (!name) return '–';
  const key = name.trim().toLowerCase().replace(/^(semi|quarter)[ -]?finals?$/, '$1-final');
  const week = /^matchweek (\d+)$/.exec(key);
  return week ? 'Jornada ' + week[1] : rounds.get(key) ?? name.trim();
}
