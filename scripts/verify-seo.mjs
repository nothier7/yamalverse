import assert from 'node:assert/strict';
import { keeperProfiles, keeperProfilePath } from '../src/app/lib/goalkeeperProfiles.ts';
import { chartFilters, matchPreviewPath } from './verify-seo-images.mjs';

const canonicalOrigin = 'https://www.yamalverse.com';
const base = new URL(process.argv[2] ?? 'http://localhost:3000');
const matchups = new Map([
  ['/opponents/real-madrid', 'Real Madrid'],
  ['/opponents/atletico-madrid', 'Atlético Madrid'],
  ['/opponents/psg', 'PSG'],
  ['/opponents/bayern-munich', 'Bayern Munich'],
  ['/opponents/athletic-club', 'Athletic Club'],
  ['/opponents/real-betis', 'Real Betis'],
  ['/opponents/villarreal', 'Villarreal'],
  ['/opponents/france', 'France'],
]);
const records = ['/finals', '/knockouts', '/champions-league', '/la-liga', '/copa-del-rey', '/spanish-super-cup', '/world-cup', '/euros', '/nations-league'];
const articles = ['/insights/finals', '/insights/champions-league-knockouts', '/insights/el-clasico'];
const tools = ['/chart-builder', '/young-stars', '/young-stars/club'];
const priorityPaths = ['/studio', ...tools, ...records, ...articles, '/competitions', '/insights', '/', '/opponents', '/opponents/compare', '/big-games', '/per90', '/records', '/methodology', '/honours', ...matchups.keys()];
const socialImage = `${canonicalOrigin}/og-image.jpeg`;
const matchPreviews = new Set();
const chartRoutes = new Map([
  ['/pitch-maps', '/pitch-maps/chart'], ['/movement', '/movement/chart'],
  ['/chemistry', '/chemistry/chart'],
  ['/attacking-threat', '/attacking-threat/chart'],
  ['/shooting/shot-map', '/shooting/shot-map/chart'],
  ...[...matchups.keys()].map(path => [path, '/opponents/preview']),
  ['/on-off', '/on-off/chart'],
  ['/big-games/clutch', '/big-games/clutch/chart'],
  ['/shooting/goalkeepers', '/shooting/goalkeepers/chart'],
  ['/chemistry/goal-combinations', '/chemistry/goal-combinations/chart'],
  ['/shooting/evolution', '/shooting/evolution/chart'],
  ['/passing/line-breaking', '/passing/line-breaking/chart'],
  ['/finishing', '/finishing/chart'],
  ['/speed', '/speed/chart'], ['/euros', '/competitions/chart'], ['/champions-league', '/competitions/chart'],
  ['/opponents/compare', '/opponents/compare/preview'], ['/world-cup', '/world-cup/chart'],
  ['/playmaking', '/playmaking/chart'], ['/big-games', '/big-games-preview'],
  ['/chance-creation', '/chance-creation/chart'],
  ['/passing', '/passing/chart'], ['/defense', '/defense/chart'],
  ['/shooting/xg-xa', '/shooting/xg-xa/chart'],
  ['/shooting', '/shooting/chart'], ['/fouls-drawn', '/fouls-drawn/chart'],
]);
const bigGames = { en: '/big-games', es: '/es/grandes-partidos', fr: '/fr/grands-matchs', 'pt-BR': '/pt/grandes-jogos', ca: '/ca/grans-partits' };
const homeReports = ['/top-right-lamine', '/yamal-vs-messi', '/yamal-vs-ronaldo', '/yamal-vs-messi-vs-ronaldo'];
const homes = { en: '/', es: '/es', fr: '/fr', 'pt-BR': '/pt', ca: '/ca' };
const archives = { en: '/matches', es: '/es/partidos', fr: '/fr/matchs', 'pt-BR': '/pt/jogos', ca: '/ca/partits' };
const defense = { en: '/defense', es: '/es/defensa', fr: '/fr/defense', 'pt-BR': '/pt/defesa', ca: '/ca/defensa' };
const recordTranslations = new Map([
  ['/opponents/real-madrid', '/es/rivales/real-madrid'],
  ['/opponents/atletico-madrid', '/es/rivales/atletico-madrid'],
  ['/opponents/psg', '/es/rivales/psg'],
  ['/opponents/bayern-munich', '/es/rivales/bayern-munich'],
  ['/opponents/athletic-club', '/es/rivales/athletic-club'],
  ['/opponents/real-betis', '/es/rivales/real-betis'],
  ['/opponents/villarreal', '/es/rivales/villarreal'],
  ['/opponents/france', '/es/rivales/francia'],
  ['/competitions', '/es/competiciones'],
  ['/finals', '/es/finales'],
  ['/knockouts', '/es/eliminatorias'],
  ['/champions-league', '/es/champions-league'],
  ['/la-liga', '/es/la-liga'],
  ['/copa-del-rey', '/es/copa-del-rey'],
  ['/spanish-super-cup', '/es/supercopa-de-espana'],
  ['/world-cup', '/es/mundial'],
  ['/euros', '/es/eurocopa'],
  ['/nations-league', '/es/liga-de-naciones'],
]);
const localized = new Map([
  ...recordTranslations,
  ['/opponents', '/es/rivales'],
  ['/opponents/compare', '/es/rivales/comparar'],
  ['/honours', '/es/palmares'], ['/seasons', '/es/temporadas'],
  ['/methodology', '/es/metodologia'],
]);
const reports = [
  { en: '/on-off', es: '/es/en-el-campo', fr: '/fr/sur-le-terrain', 'pt-BR': '/pt/em-campo', ca: '/ca/al-camp' },
  { en: '/stats', es: '/es/estadisticas', fr: '/fr/statistiques', 'pt-BR': '/pt/estatisticas', ca: '/ca/estadistiques' },
  { en: '/big-games/clutch', es: '/es/grandes-partidos/decisivo', fr: '/fr/grands-matchs/decisif', 'pt-BR': '/pt/grandes-jogos/decisivo', ca: '/ca/grans-partits/decisiu' },
  { en: '/speed', es: '/es/velocidad', fr: '/fr/vitesse', 'pt-BR': '/pt/velocidade', ca: '/ca/velocitat' },
  { en: '/pitch-maps', es: '/es/mapas-de-campo', fr: '/fr/cartes-du-terrain', 'pt-BR': '/pt/mapas-de-campo', ca: '/ca/mapes-de-camp' },
  { en: '/movement', es: '/es/movimiento', fr: '/fr/deplacements', 'pt-BR': '/pt/movimento', ca: '/ca/moviment' },
  { en: '/availability', es: '/es/disponibilidad', fr: '/fr/disponibilite', 'pt-BR': '/pt/disponibilidade', ca: '/ca/disponibilitat' },
  { en: '/chemistry', es: '/es/quimica', fr: '/fr/affinites', 'pt-BR': '/pt/quimica', ca: '/ca/quimica' },
  { en: '/teammates', es: '/es/companeros', fr: '/fr/coequipiers', 'pt-BR': '/pt/companheiros', ca: '/ca/companys' },
  { en: '/attacking-threat', es: '/es/amenaza-ofensiva', fr: '/fr/menace-offensive', 'pt-BR': '/pt/ameaca-ofensiva', ca: '/ca/amenaca-ofensiva' },
  { en: '/shooting/shot-map', es: '/es/remates/mapa', fr: '/fr/tirs/carte', 'pt-BR': '/pt/finalizacoes/mapa', ca: '/ca/xuts/mapa' },
  { en: '/shooting/goalkeepers', es: '/es/remates/porteros', fr: '/fr/tirs/gardiens', 'pt-BR': '/pt/finalizacoes/goleiros', ca: '/ca/xuts/porters' },
  { en: '/chemistry/goal-combinations', es: '/es/quimica/combinaciones-de-gol', fr: '/fr/affinites/passeurs', 'pt-BR': '/pt/quimica/duplas-de-gol', ca: '/ca/quimica/combinacions-de-gol' },
  { en: '/shooting/evolution', es: '/es/remates/evolucion', fr: '/fr/tirs/evolution', 'pt-BR': '/pt/finalizacoes/evolucao', ca: '/ca/xuts/evolucio' },
  { en: '/passing/line-breaking', es: '/es/pases/romper-lineas', fr: '/fr/passes/lignes-cassees', 'pt-BR': '/pt/passes/quebra-de-linhas', ca: '/ca/passades/trencar-linies' },
  { en: '/finishing', es: '/es/definicion', fr: '/fr/finition', 'pt-BR': '/pt/finalizacao', ca: '/ca/definicio' },
  { en: '/calendar', es: '/es/calendario', fr: '/fr/calendrier', 'pt-BR': '/pt/calendario', ca: '/ca/calendari' },
  { en: '/matchday', es: '/es/dia-de-partido', fr: '/fr/jour-de-match', 'pt-BR': '/pt/dia-de-jogo', ca: '/ca/dia-de-partit' },
  { en: '/stat-cards', es: '/es/tarjetas', fr: '/fr/cartes', 'pt-BR': '/pt/cartoes', ca: '/ca/targetes' },
  { en: '/passing', es: '/es/pases', fr: '/fr/passes', 'pt-BR': '/pt/passes', ca: '/ca/passades' },
  { en: '/playmaking', es: '/es/creacion-de-juego', fr: '/fr/creation', 'pt-BR': '/pt/criacao', ca: '/ca/creacio' },
  { en: '/chance-creation', es: '/es/creacion-de-ocasiones', fr: '/fr/creation-occasions', 'pt-BR': '/pt/criacao-de-chances', ca: '/ca/creacio-docasions' },
  { en: '/shooting/xg-xa', es: '/es/remates/xg-xa', fr: '/fr/tirs/xg-xa', 'pt-BR': '/pt/finalizacoes/xg-xa', ca: '/ca/xuts/xg-xa' },
  { en: '/shooting', es: '/es/remates', fr: '/fr/tirs', 'pt-BR': '/pt/finalizacoes', ca: '/ca/xuts' },
  { en: '/fouls-drawn', es: '/es/faltas-recibidas', fr: '/fr/fautes-subies', 'pt-BR': '/pt/faltas-sofridas', ca: '/ca/faltes-rebudes' },
  { en: '/dribbles', es: '/es/regates', fr: '/fr/dribbles', 'pt-BR': '/pt/dribles', ca: '/ca/regats' },
  { en: '/coverage', es: '/es/cobertura', fr: '/fr/couverture', 'pt-BR': '/pt/cobertura', ca: '/ca/cobertura' },
];

async function get(path, expectedStatus = 200) {
  const response = await fetch(new URL(path, base), {
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
    headers: { 'user-agent': 'Twitterbot' },
  });
  assert.equal(response.status, expectedStatus, path);
  if (expectedStatus === 200) assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, path);
  return response.text();
}

function attributes(html, tag) {
  return Array.from(html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, 'gi')), ([element]) =>
    Object.fromEntries(Array.from(element.matchAll(/([\w:-]+)="([^"]*)"/g), ([, key, value]) => [key, value])),
  );
}

function checkPage(path, html) {
  const canonicalUrl = new URL(path, canonicalOrigin);
  const { lang, translations } = pages.get(canonicalUrl.pathname) ?? { lang: 'en' };
  if (translations?.en !== '/matches' || !/^\?page=\d+$/.test(canonicalUrl.search)) canonicalUrl.search = '';
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const links = attributes(html, 'link');
  const tags = attributes(html, 'meta');
  const meta = (key) => tags.find(({ name, property }) => name === key || property === key)?.content?.replaceAll('&amp;', '&');

  assert.deepEqual(
    links.filter(({ rel }) => rel === 'canonical').map(({ href }) => new URL(href).href),
    [canonicalUrl.href],
    `${path} canonical`,
  );
  assert.equal(title?.match(/\bYamalverse\b/g)?.length, 1, `${path} title: ${title}`);
  assert.ok(meta('description')?.trim(), `${path} description`);
  assert.doesNotMatch(meta('robots') ?? '', /\bnoindex\b/i, path);
  const comparison = canonicalUrl.pathname.match(/\/yamal-vs-(messi|ronaldo|messi-vs-ronaldo)$/);
  assert.equal(attributes(html, 'html')[0].lang, lang, path + ' language');
  const query = new URL(path, canonicalOrigin).searchParams;
  const map = translations?.en === '/fouls-drawn' && query.get('view') === 'map';
  const chart = map ? '/fouls-drawn/map/chart' :
    translations?.en === '/big-games' && query.has('against') ? '/big-games/seasons/preview' : chartRoutes.get(translations?.en);
  const studio = translations?.en === '/stat-cards';
  const tool = tools.includes(canonicalUrl.pathname);
  if (!tool && !comparison && !chart && !studio) assert.equal(new URL(meta('og:url')).href, canonicalUrl.href, `${path} Open Graph URL`);
  const languages = links.filter(l => l.rel === 'alternate' && (l.hrefLang || l.hreflang))
    .map(l => [l.hrefLang ?? l.hreflang, new URL(l.href).href]);
  const targets = translations ? { ...translations, 'x-default': translations.en } : {};
  const expectedLanguages = Object.entries(targets).map(([tag, target]) => [tag, canonicalOrigin + target + canonicalUrl.search]);
  assert.deepEqual(languages.sort(), expectedLanguages.sort(), path + ' alternate languages');
  const match = translations?.en.match(/^\/matches\/(\d+)$/);
  if (match) {
    assert.equal(meta('og:description'), meta('description'), path + ' social and search descriptions');
    assert.equal(meta('twitter:description'), meta('description'), path + ' card and search descriptions');
    if (match[1] === '193') {
      // The equaliser at Valencia is early enough to appear in the snippet in every language.
      assert.match(meta('description'), /Lewandowski/, path + ' assist recipient');
      assert.match(meta('description'), /45\+6′/, path + ' added time');
    }
    const preview = matchPreviewPath(meta('og:image'), canonicalOrigin, match[1], lang);
    if (translations.en === details[0]) matchPreviews.add(preview);
    assert.equal(meta('twitter:image'), meta('og:image'), path);
    assert.equal(meta('og:image:width'), '1200');
    assert.equal(meta('og:image:height'), '630');
    assert.match(meta('og:image:alt'), /Lamine Yamal/);
  } else if (tool) {
    const record = new URL(meta('og:url'));
    const image = new URL(meta('og:image'));
    assert.equal(record.origin + record.pathname, canonicalUrl.href);
    assert.equal(image.origin + image.pathname, canonicalUrl.href + '/preview');
    assert.equal(image.search, record.search);
    assert.equal(meta('twitter:image'), image.href);
    assert.equal(meta('og:image:width'), '1200');
    assert.equal(meta('og:image:height'), '630');
    assert.ok(meta('og:image:alt')?.trim());
    assert.equal(record.searchParams.size, canonicalUrl.pathname === '/chart-builder' ? 7 : record.searchParams.has('days') ? 3 : 2);
    if (path === '/young-stars/club') assert.equal(record.search, '?player=all&age=18');
    if (path === '/young-stars') assert.equal(record.search, '?player=all&caps=20');
    for (const [key, value] of new URL(path, canonicalOrigin).searchParams) {
      if (key.startsWith('utm_')) assert.ok(!record.searchParams.has(key));
      else assert.equal(record.searchParams.get(key), value);
    }
  } else if (studio) {
    const image = new URL(meta('og:image'));
    const record = new URL(meta('og:url'));
    assert.equal(record.origin + record.pathname, canonicalUrl.href);
    assert.equal(image.origin, canonicalOrigin);
    assert.match(image.pathname, /^\/cards\/match\/[1-9]\d*\/[a-z]{2}-preview\.png$/);
    assert.ok(image.pathname.endsWith('/' + lang.split('-')[0] + '-preview.png'));
    assert.equal(meta('twitter:image'), image.href);
    assert.equal(meta('og:image:width'), '1200');
    assert.equal(meta('og:image:height'), '630');
    const incoming = new URL(path, canonicalOrigin).searchParams;
    if (incoming.has('match')) {
      assert.equal(image.pathname.split('/')[3], incoming.get('match'));
      for (const key of ['style', 'stats']) assert.equal(image.searchParams.get(key), incoming.get(key));
      for (const key of ['match', 'style', 'stats', 'format']) assert.equal(record.searchParams.get(key), incoming.get(key));
      assert.equal(record.searchParams.size, 4);
    }
  } else if (chart) {
    const image = new URL(meta('og:image'));
    const record = new URL(meta('og:url'));
    assert.equal(image.origin + image.pathname, canonicalOrigin + chart, path);
    assert.equal(record.origin + record.pathname, canonicalUrl.href, path);
    const filters = chartFilters(image, lang);
    assert.equal(meta('twitter:image'), image.href, path);
    assert.equal(meta('og:image:width'), '1200', path);
    assert.equal(meta('og:image:height'), '630', path);
    assert.ok(meta('og:image:alt')?.trim(), path + ' image alt');
    const expected = new URLSearchParams(query);
    for (const key of ['page', 'utm_source', 'utm_medium']) expected.delete(key);
    if (map) {
      assert.equal(filters.has('view'), false, path);
      filters.set('view', 'map');
      const download = attributes(html, 'a').find(a => a.download === 'lamine-yamal-foul-map.png');
      assert.equal(download?.href.replaceAll('&amp;', '&'), image.pathname + image.search, path + ' download');
    }
    if (translations?.en === '/opponents/compare' && expected.size === 0) {
      expected.set('left', 'real-madrid');
      expected.set('right', 'atletico-madrid');
    }
    if (chart === '/shooting/evolution/chart' && !expected.size) {
      for (const key of ['from', 'to']) {
        const period = filters.get(key);
        assert.match(period, /^20\d\d-\d\d$/, path);
        expected.set(key, period);
      }
      assert.notEqual(expected.get('from'), expected.get('to'), path);
    }
    if (chart === '/opponents/preview') {
      assert.equal(filters.get('opponent'), translations.en.split('/').pop());
      filters.delete('opponent');
    }
    if (chart === '/shooting/goalkeepers/chart' && translations.en.startsWith('/shooting/goalkeepers/')) {
      const profile = keeperProfiles.find(p => keeperProfilePath(p.slug) === translations.en);
      assert.ok(profile, path);
      assert.equal(filters.get('keeper'), String(profile.id), path);
      filters.delete('keeper');
    }
    if (chart === '/competitions/chart') {
      assert.equal(filters.get('competition'), translations.en.slice(1));
      filters.delete('competition');
    }
    for (const actual of [filters, record.searchParams]) {
      assert.deepEqual([...actual].sort(), [...expected].sort(), path + ' shared filters');
    }
  } else if (comparison) {
    const incoming = new URL(path, canonicalOrigin).searchParams;
    const image = new URL(meta('og:image'));
    assert.equal(image.origin + image.pathname, canonicalOrigin + '/comparison-preview');
    const params = image.searchParams;
    assert.equal(params.get('locale'), lang === 'pt-BR' ? 'pt' : lang);
    assert.equal(params.get('rival'), comparison[1] === 'messi-vs-ronaldo' ? 'both' : comparison[1]);
    assert.equal(params.get('mode'), incoming.get('mode') ?? 'age');
    assert.equal(params.get('team'), incoming.get('team') ?? 'all');
    assert.equal(params.get('stat'), incoming.get('stat') ?? 'ga');
    assert.match(params.get('at'), /^[1-9]\d*$/);
    if (incoming.has('at')) assert.equal(params.get('at'), incoming.get('at'));
    assert.equal(params.size, 6, 'No UTM or extra parameters in preview URL');
    const shared = new URL(canonicalUrl);
    if (incoming.has('mode')) for (const key of ['mode', 'team', 'stat', 'at']) shared.searchParams.set(key, params.get(key));
    assert.equal(meta('og:url'), shared.href, path);
    assert.equal(meta('twitter:image'), image.href);
    assert.equal(meta('og:image:width'), '1200');
    assert.equal(meta('og:image:height'), '630');
    assert.match(meta('og:image:alt'), /Lamine Yamal/);
    assert.equal(meta('og:description'), meta('og:image:alt'));
    assert.equal(meta('twitter:description'), meta('og:description'));
  } else assert.equal(meta('og:image'), socialImage, `${path} Open Graph image`);

  if (!tool && !chart && priorityPaths.includes(translations?.en ?? canonicalUrl.pathname)) {
    assert.equal(meta('og:description'), meta('description'), `${path} Open Graph description`);
    assert.equal(meta('twitter:description'), meta('description'), `${path} Twitter description`);
    assert.equal(meta('twitter:image'), socialImage, `${path} Twitter image`);
  }
  return title;
}

const [sitemap, robots] = await Promise.all([get('/sitemap.xml'), get('/robots.txt')]);
assert.ok(robots.split(/\r?\n/).includes(`Sitemap: ${canonicalOrigin}/sitemap.xml`), 'robots sitemap URL');
const groups = robots.trim().split(/\r?\n\s*\r?\n/).map(block => block.toLowerCase().split(/\r?\n/));
for (const agent of ['gptbot', 'meta-externalagent', 'oai-searchbot', 'chatgpt-user', 'meta-webindexer', 'googlebot', 'bingbot']) {
  const group = groups.find(lines => lines.includes('user-agent: ' + agent)) ??
    groups.find(lines => lines.includes('user-agent: *'));
  assert.ok(group, 'Missing crawler policy for ' + agent);
  const optOut = ['gptbot', 'meta-externalagent'].includes(agent);
  assert.equal(group.includes('disallow: /'), optOut, agent);
  assert.equal(group.includes('allow: /'), !optOut, agent);
}
assert.doesNotMatch(sitemap, /<lastmod>/i, 'no unverified sitemap timestamps');
const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, location]) => new URL(location));
assert.equal(new Set(urls.map(({ href }) => href)).size, urls.length, 'unique sitemap URLs');
const paths = urls.map((url) => {
  assert.equal(url.href, `${canonicalOrigin}${url.pathname}`, 'canonical sitemap URL');
  return url.pathname;
});
const sitemapPaths = new Set(paths);
for (const path of priorityPaths) assert.ok(sitemapPaths.has(path), `sitemap includes ${path}`);

const titles = [];
const details = paths.filter(path => /^\/matches\/\d+$/.test(path));
assert.ok(details.length > 0, 'no match detail URLs in sitemap');
const seasons = paths.filter(path => path.startsWith('/seasons/'));
for (const path of seasons) localized.set(path, path.replace('/seasons/', '/es/temporadas/'));
const pages = new Map();
function register(translations) {
  for (const [lang, path] of Object.entries(translations)) {
    assert.ok(sitemapPaths.has(path), 'missing sitemap URL: ' + path);
    pages.set(path, { lang, translations });
  }
}
for (const [en, es] of localized) register({ en, es });
for (const translations of [homes, archives, defense, bigGames, ...reports]) register(translations);
const keepers = reports.find(r => r.en === '/shooting/goalkeepers');
for (const {slug} of keeperProfiles) {
  register(Object.fromEntries(Object.entries(keepers).map(([lang, root]) => [lang, root + '/' + slug])));
  chartRoutes.set(keeperProfilePath(slug), '/shooting/goalkeepers/chart');
}
const calendars = reports.find(report => report.en === '/calendar');
for (const path of paths.filter(path => /^\/calendar\/\d+$/.test(path))) {
  const id = path.split('/').at(-1);
  register(Object.fromEntries(Object.entries(calendars).map(([lang, calendar]) => [lang, calendar + '/' + id])));
}
const milestones = ['age-18', 'age-19', 'first-50-games', 'first-100-games', 'first-150-games', 'first-200-games', '50-goal-contributions', '100-goal-contributions']
  .map(slug => '/yamal-vs-messi-vs-ronaldo/' + slug);
for (const story of milestones) chartRoutes.set(story, story + '/chart');
for (const report of [...homeReports, ...milestones]) {
  register(Object.fromEntries(Object.entries(homes).map(([lang, home]) => [lang, (home === '/' ? '' : home) + report])));
}
for (const path of details) {
  const id = path.split('/').at(-1);
  register(Object.fromEntries(Object.entries(archives).map(([lang, archive]) => [lang, archive + '/' + id])));
}
assert.ok(seasons.some(path => path.includes('spain-')) && seasons.some(path => path.startsWith('/seasons/20')));
const samples = new Set([details[0], details.at(-1), details[Math.floor(details.length / 2)], '/matches/193']);
const archiveRows = [];
const summaries = new Map();
const coverage = new Map();
const dashboard = new Map();
function checkCoverage(body, path) {
  const total = Number(body.match(/data-fixtures="(\d+)"/)?.[1]);
  const counts = attributes(body, 'details').filter(el => el['data-coverage'])
    .map(el => [el['data-coverage'], Number(el['data-count'])]);
  assert.ok(total > 0 && counts.every(([, n]) => n >= 0 && n <= total), path);
  assert.equal(new Set(counts.map(([key]) => key)).size, 26, path);
  const query = path.split('?')[1] || '';
  if (!query) assert.equal(total, details.length);
  if (!dashboard.has(query)) dashboard.set(query, { total, counts });
  assert.deepEqual({ total, counts }, dashboard.get(query), path + ' dashboard parity');
}
function recordSnapshot(path, body) {
  const es = path.startsWith('/es/');
  const section = body.match(/<section\b[^>]*aria-label="(?:Rendimiento total|Performance totals)"[^>]*>([\s\S]*?)<\/section>/i)?.[1];
  assert.ok(section, path + ' totals');
  const totals = Array.from(section.matchAll(/<dd\b[^>]*>([\s\S]*?)<\/dd>/gi), ([, value]) => {
    if (value.includes('–')) return null;
    const number = Number(es ? value.replaceAll('.', '').replace(',', '.') : value.replaceAll(',', ''));
    assert.ok(Number.isFinite(number), path + ' stat: ' + value);
    return number;
  });
  assert.ok(totals.length >= 9, path + ' missing stats or results');
  const prefix = es ? '/es/partidos/' : '/matches/';
  const ids = attributes(body, 'a').map(link => link.href).filter(href => href?.startsWith(prefix))
    .map(href => href.slice(prefix.length)).sort();
  assert.ok(ids.length, path + ' match links');
  assert.match(body, /aria-haspopup="dialog"/, path + ' share');
  return { totals, ids };
}
async function* pagesToCheck() {
  const todo = paths.filter(path => {
    const en = pages.get(path)?.translations.en;
    return !en?.startsWith('/matches/') || samples.has(en) || process.argv.includes('--all-matches');
  });
  // Fetch local batches in parallel but preserve sitemap order for comparisons.
  const limit = ['127.0.0.1', 'localhost'].includes(base.hostname) ? 5 : 1;
  for (let i = 0; i < todo.length; i += limit) {
    const batch = todo.slice(i, i + limit);
    const html = await Promise.all(batch.map(path => get(path)));
    for (const [j, path] of batch.entries()) yield [path, html[j]];
  }
}
for await (const [path, html] of pagesToCheck()) {
  const { lang, translations } = pages.get(path) ?? {};
  if (/^\/(es|fr|pt|ca)(\/|$)/.test(path)) assert.ok(translations, 'unexpected translation: ' + path);
  const isDetail = translations?.en.startsWith('/matches/');
  titles.push(checkPage(path, html));
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  if (path === '/es/competiciones' || path === '/es/rivales') {
    const links = attributes(body, 'a').map(link => link.href);
    for (const key of path === '/es/competiciones' ? records : matchups.keys()) {
      assert.ok(links.includes(localized.get(key)), path + ' missing ' + key);
    }
  }
  if (path === '/world-cup' || path === '/es/mundial') {
    assert.match(body, /id="world-cup-2026"/);
    assert.match(body, /fifatrainingcentre\.com/);
    assert.match(body, /Saudi Arabia|Arabia Saudí/);
    assert.match(body, /download="lamine-yamal-world-cup-2026.png"/);
  }
  if (path === '/es/rivales/real-madrid') {
    assert.match(titles.at(-1), /El Clásico/);
    assert.match(body, /Filtrar partidos del Clásico/);
  }
  if (path === '/opponents/compare' || path === '/es/rivales/comparar') {
    assert.match(body, /Real Madrid/);
    assert.match(body, /Atlético/);
    assert.match(body, /download=/);
  } else if (path.startsWith('/es/rivales/')) {
    assert.match(body, /Último enfrentamiento/);
    const heading = body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1].replace(/<[^>]+>/g, '');
    assert.match(heading, /^Lamine Yamal vs\. .+/, path);
    assert.ok(titles.at(-1).includes(heading), path + ' title and heading');
  }
  if (path !== '/competitions' && path !== '/es/competiciones' &&
      (recordTranslations.has(path) || [...recordTranslations.values()].includes(path))) {
    summaries.set(path, recordSnapshot(path, body));
  }
  if (path === '/competitions' || path === '/insights') {
    const links = attributes(body, 'a').map(({ href }) => href);
    for (const target of path === '/competitions' ? records : articles) assert.ok(links.includes(target), target);
  }
  if (records.includes(path)) {
    assert.match(body, /Match history/);
    assert.match(body, /Avg. rating/);
    assert.match(body, /href="\/matches\/\d+"/);
    assert.match(body, /aria-haspopup="dialog"/);
  }
  if (articles.includes(path)) {
    assert.match(body, /<article/);
    assert.match(body, /<figure/);
    assert.match(body, /href="\/matches\/\d+"/);
    assert.match(html, /"@type":"Article"/);
  }
  if (path === '/methodology' || path === '/es/metodologia') {
    const es = path.startsWith('/es/');
    const section = body.match(/<section\b[^>]*id="coverage"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
    assert.match(section, es ? /Último partido:/ : /Latest match:/);
    assert.match(section, es ? /href="\/es\/partidos\/\d+"/ : /href="\/matches\/\d+"/);
    assert.match(section, es ? /Valoración/ : /Player rating/);
    assert.match(section, es ? /Recuperaciones de balón/ : /Ball recoveries/);
    assert.match(section, es ? /Bloqueos totales/ : /Total blocks/);
    assert.ok(attributes(body, 'a').some(a => a.href === defense[lang]), path + ' defense link');
    const counts = Array.from(section.replaceAll('<!-- -->', '').matchAll(/<dd\b[^>]*><span[^>]*>(\d+) \/ (\d+)<\/span>[\s\S]*?<strong[^>]*>([\d.,]+)%<\/strong>/g),
      ([, n, total, pct]) => {
        assert.ok(Number(total) > 0 && Number(n) <= Number(total));
        assert.equal(Number(pct.replace(',', '.')), Math.round(1000 * Number(n) / Number(total)) / 10);
        return [Number(n), Number(total)];
      });
    assert.equal(counts.length, 18);
    coverage.set(path, counts);
  }
  if (translations?.en === '/coverage') checkCoverage(body, path);
  if (path === '/honours') {
    assert.match(titles.at(-1), /Trophies: \d+ Titles/);
    assert.match(body, /has won \d+ team trophies/);
  }
  if (path === '/seasons') {
    const links = attributes(body, 'a').map(link => link.href);
    for (const season of seasons) assert.ok(links.includes(season), season);
  }
  if (seasons.includes(path)) {
    assert.match(body, /Match history/);
    assert.match(body, /href="\/matches\/\d+"/);
  }
  if (path === '/records') assert.match(body, /id="milestone-countdown"/);
  if (isDetail && lang === 'en') assert.match(body, /aria-label="Related records"/);
  if (isDetail) assert.match(body, /aria-haspopup="dialog"/);
  if (translations?.en === '/matches/193') assert.match(body, /<main\b[^>]*>[\s\S]*45\+6′[\s\S]*<\/main>/, path + ' visible recap');
  if (translations?.en === '/' || translations?.en === '/defense') {
    const links = attributes(body, 'a').map(a => a.href);
    assert.ok(links.some(href => href?.startsWith(archives[lang] + '/') && pages.get(href)?.lang === lang),
      path + ' localized match links');
    if (translations.en === '/') {
      assert.ok(links.includes(archives[lang]), path + ' archive link');
      assert.ok(links.includes(defense[lang]), path + ' defense link');
    }
  }
  if (translations?.en === '/matches') {
    const expected = details.map(detail => pages.get(detail).translations[lang]);
    const rows = path === '/matches' ? archiveRows : [];
    let archive = body;
    let page = 1;
    while (true) {
      const links = attributes(archive, 'a');
      const matches = links.map(l => l.href).filter(href => href?.startsWith(path + '/') && /^\d+$/.test(href.slice(path.length + 1)));
      assert.ok(matches.length > 0, path + ' missing SSR match links on page ' + page);
      rows.push(...matches);
      assert.ok(rows.length <= expected.length, 'archive pagination repeated matches');
      const next = links.find(l => l.rel === 'next');
      if (!next) break;
      page++;
      assert.equal(next.href, path + '?page=' + page);
      const nextPage = await get(next.href);
      checkPage(next.href, nextPage);
      archive = nextPage.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    }
    assert.deepEqual([...rows].sort(), [...expected].sort(), path + ' archive and sitemap agree');
  }
  if (path === '/per90') {
    assert.match(body, /Goals per game/);
    assert.match(body, /Goals per 90/);
  }
  if (path === '/opponents') {
    const links = attributes(body, 'a').map(({ href }) => href);
    for (const href of matchups.keys()) assert.ok(links.includes(href), `Explorer links to ${href}`);
  }
  if (path === '/opponents/real-madrid') {
    assert.match(titles.at(-1), /El Clásico/);
    assert.match(body, /href="\/insights\/el-clasico"/);
    assert.match(body, /Filter El Clásico matches/);
    assert.match(body, /Clásico milestones/);
  }
  if (path === '/insights/el-clasico') assert.match(body, /href="\/opponents\/real-madrid"/);
  if (matchups.has(path)) {
    const heading = body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1].replace(/<[^>]+>/g, '');
    assert.equal(heading, `Lamine Yamal vs ${matchups.get(path)}`, path);
    assert.ok(titles.at(-1).includes(matchups.get(path)), `${path} title`);
    assert.match(body, /href="\/matches\/\d+"/, `${path} server-rendered match links`);
    assert.match(body, /Latest meeting/);
    assert.match(body, /aria-haspopup="dialog"/);
    assert.match(body, /Match history/i, `${path} match history`);
  }
  if (path === '/') {
    const schema = Array.from(
      html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi),
      ([, json]) => JSON.parse(json),
    );
    assert.equal(schema.find((entry) => entry['@type'] === 'WebSite')?.url, canonicalOrigin, 'WebSite schema URL');
    const snapshot = body.match(/<section\b[^>]*id="season-snapshot"[^>]*>([\s\S]*?)<\/section>/i)?.[1] ?? '';
    assert.ok(/<dd\b[^>]*>\d+<\/dd>/i.test(snapshot), 'Homepage server-rendered appearances');
    assert.ok(/G\+A\/90<\/dt>\s*<dd\b[^>]*>(?:\d+\.\d{2}|[\s\S]*?Unavailable<\/span>)<\/dd>/i.test(snapshot),
      'Homepage server-rendered rate or explicit missing value');
  }
  if (path === '/per90' || path === '/motm') {
    assert.ok(/<tbody\b[^>]*>[\s\S]*?<td\b[^>]*>\d+<\/td>/i.test(body), `${path} server-rendered competition counts`);
    assert.ok(/All competitions/i.test(body), `${path} overall summary`);
  }
  if (translations?.en === '/') {
    const links = attributes(body, 'a').map(link => link.href);
    for (const target of [...homeReports, '/big-games', ...reports.map(item => item.en)]) {
      const expected = pages.get(target).translations[lang];
      assert.ok(links.includes(expected), path + ' homepage link ' + expected);
    }
    if (lang === 'es') assert.ok(links.includes('/es/competiciones'));
    for (const tool of tools) assert.ok(links.includes(tool), path + ' tool link ' + tool);
  }
  if (path === '/es/grandes-partidos') {
    assert.match(body, /<h1[^>]*>Lamine Yamal en grandes partidos<\/h1>/i);
    assert.match(body, /href="\/es\/partidos\/\d+"/);
    assert.match(body, /Valoración:\s*<\/span>\s*<span[^>]*>\d/);
  }
  if (translations?.en === '/big-games') {
    assert.match(body, /id="big-game-comparison"/, path + ' performance split');
  }
  if (path === '/playmaking' || path === '/es/creacion-de-juego') {
    assert.match(body, /href="\/(matches|es\/partidos)\/\d+"/, path + ' creative match links');
    assert.match(body, /Key passes|Pases clave/i, path + ' key passes');
  }
  if (path === '/big-games') {
    assert.ok(/<h1[^>]*>Lamine Yamal vs big teams<\/h1>/i.test(body), 'Big Games heading');
    assert.ok(/href="\/matches\/\d+"/.test(body), 'Big Games server-rendered match links');
    assert.ok(/Player rating:\s*<\/span>\s*<span[^>]*>\d/i.test(body), 'Big Games server-rendered ratings');
  }
}
assert.equal(new Set(titles).size, titles.length, 'unique page titles');
assert.deepEqual(coverage.get('/methodology'), coverage.get('/es/metodologia'));
for (const [original, translated] of recordTranslations) {
  if (original === '/competitions') continue;
  assert.deepEqual(summaries.get(translated), summaries.get(original), translated + ' match links and totals');
}
await get('/opponents/unknown-opponent', 404);
await get('/es/rivales/desconocido', 404);
await get('/es/torneo-desconocido', 404);
await get('/unknown-record', 404);
await get('/insights/unknown-story', 404);
await get('/yamal-vs-messi-vs-ronaldo/age-99', 404);
await get('/speed/chart?locale=es&source=fifa&competition=ucl', 400);
await get('/competitions/chart?competition=euros&locale=en&fixture=246', 404);
await get('/seasons/unknown-season', 404);
for (const path of Object.values(archives)) await get(path + '?page=999999', 404);
await get('/cards/match/0/en-preview.png', 404);
await get('/cards/match/133/en-story.png?style=ink&stats=goals.goals', 400);
await get('/cards/match/133/en-story.png?style=ink&stats=goals.assists.minutes.unverified', 400);
await get('/cards/match/123/en-unknown.png', 404);
async function checkPreview(path, height = 630) {
  const png = await fetch(new URL(path, base), { redirect: 'error', signal: AbortSignal.timeout(20000) });
  assert.equal(png.status, 200, path);
  assert.equal(png.headers.get('content-type'), 'image/png', path);
  const bytes = Buffer.from(await png.arrayBuffer());
  assert.equal(bytes.readUInt32BE(0), 0x89504e47);
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), height);
}
for (const lang of ['es', 'en', 'fr', 'pt', 'ca']) {
  const id = details[0].split('/').at(-1);
  matchPreviews.add('/cards/match/' + id + '/' + lang + '-preview.png');
}
for (const path of matchPreviews) await checkPreview(path);
await get('/young-stars/club/preview?player=all&games=999', 400);
await get('/young-stars/preview?player=all&caps=99', 400);
await get('/chart-builder/preview?metric=forged', 400);
await get('/comparison-preview?locale=en&rival=both&stat=fake', 400);
await get('/defense/chart?locale=en&stat=fake', 400);
await get('/fouls-drawn/map/chart?locale=en&card=red&card=yellow', 400);
await get('/world-cup/chart?locale=en&year=2026&format=fake', 400);
await get('/opponents/compare/preview?locale=en&left=psg&right=psg', 400);
await get('/big-games/seasons/preview?locale=en&sample=equal', 400);
for (const locale of ['en', 'es']) {
  await checkPreview('/world-cup/chart?locale=' + locale);
  await checkPreview('/world-cup/chart?locale=' + locale + '&year=2026&format=square', 1200);
  await checkPreview('/world-cup/chart?locale=' + locale + '&year=2026&fixture=313&compare=314&metric=pressures&format=square', 1200);
}
await get('/shooting/xg-xa/chart?locale=en&stat=fake', 400);
await get('/shooting/shot-map/chart?locale=en&part=arbitrary', 400);
await get('/on-off/chart?locale=en&entry=ahead&entry=behind', 400);
await get('/big-games/clutch/chart?locale=en&state=level&state=behind', 400);
await get('/shooting/evolution/chart?locale=en&from=2024-25&to=2024-25', 400);
await get('/shooting/goalkeepers/chart?locale=en&keeper=170323&keeper=170323', 400);
await get('/chemistry/goal-combinations/chart?locale=en&partner=none&count=7', 400);
await get('/chemistry/goal-combinations/chart?locale=en&team=club&partner=1202110', 404);
await get('/passing/line-breaking/chart?locale=en&fixture=128', 404);
checkPage('/studio?rival=messi&at=100', await get('/studio?rival=messi&at=100'));
checkPage('/matches?q=Spain', await get('/matches?q=Spain'));

async function filteredPage(path) {
  const html = await get(path);
  checkPage(path, html);
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

let filteredArchiveIds;
for (const path of Object.values(archives)) {
  const body = await filteredPage(path + '?result=W&top=20&rating=8&dribbles=3&utm_source=statcard');
  const ids = attributes(body, 'a').map(a => a.href)
    .filter(href => href?.startsWith(path + '/')).map(href => href.slice(path.length + 1));
  assert.ok(ids.length > 0, path + ' filtered match links');
  assert.match(body, /(?:UEFA|FIFA) #(?:[1-9]|1\d|20)\b/, path + ' rank evidence');
  filteredArchiveIds ??= ids;
  assert.deepEqual(ids, filteredArchiveIds, path + ' advanced results');
}

for (const [path, filters] of [
  ['/chart-builder', 'metric=dribbles&compare=attempts&team=club&period=last10&style=bar&view=form'],
  ['/world-cup', 'fixture=313&compare=314&metric=pressures'],
  ['/es/mundial', 'fixture=312&compare=308&metric=breaks'],
  ['/young-stars', 'player=vinicius&caps=10'],
  ['/young-stars', 'player=legends&caps=20'],
  ['/young-stars', 'player=pele&caps=15'],
  ['/young-stars/club', 'player=bellingham&games=25'],
  ['/young-stars/club', 'player=all&age=17&days=40'],
  ['/playmaking', 'team=club&period=season%3A2024%2F25&stat=assists&top=15&mode=total'],
  ['/es/creacion-de-juego', 'team=international&stat=crosses'],
  ['/passing', 'team=club&period=season%3A2025%2F26&competition=La+Liga&source=pitchapi'],
  ['/es/pases', 'team=international&period=year%3A2024&source=archive'],
  ['/speed', 'competition=ucl&metric=distance&period=2024-25'],
  ['/es/velocidad', 'source=fifa&metric=sprints'],
  ['/champions-league', 'fixture=246&metric=speed'],
  ['/es/eurocopa', 'fixture=192&metric=speed'],
  ...Object.values(defense).map(path => [path, 'team=club&period=season%3A2025%2F26&competition=La+Liga&stat=tackles&mode=per90']),
  ['/shooting', 'team=club&period=season%3A2024%2F25&competition=La+Liga&stat=accuracy'],
  ['/es/remates', 'team=international&stat=accuracy'],
  ['/fouls-drawn', 'min=90&opponent=real-madrid'],
  ['/es/faltas-recibidas', 'team=international&period=year%3A2024&min=90'],
  ['/fouls-drawn', 'view=map&card=red'],
  ['/es/faltas-recibidas', 'view=map&competition=all&zone=right&card=yellow'],
  ...Object.values(bigGames).map(path => [path, 'team=club&view=ranked&top=15']),
  ['/es/grandes-partidos', 'team=international&view=knockout&round=finals'],
  ['/opponents/compare', 'left=real-madrid&right=psg&season=2025-26&stage=knockouts'],
  ['/es/rivales/comparar', 'team=international&left=france&right=germany&year=2024'],
  ...Object.values(bigGames).map(path => [path, 'season=2025%2F26&against=2024%2F25&sample=equal']),
]) {
  const body = await filteredPage(path + '?' + filters + '&utm_source=statcard&utm_medium=share');
  if (path === '/champions-league' || path === '/es/eurocopa') {
    const query = new URLSearchParams(filters);
    const name = path === '/champions-league' ? 'champions-league' : 'euros';
    const filename = ['lamine-yamal', name, query.get('fixture'), query.get('metric')].join('-') + '.png';
    assert.equal(attributes(body, 'a').find(a => a.download)?.download, filename, path + ' first fixture');
  }
  const preview = attributes(body, 'meta').find(tag => tag.property === 'og:image');
  const image = new URL(preview.content.replaceAll('&amp;', '&'));
  await checkPreview(image.pathname + image.search);
}

for (const [path, query] of [
  ['/calendar', 'year=2024&team=international&stat=minutes'],
  ['/stat-cards', 'match=192&style=ink&format=portrait&stats=dribbles.minutes.assists.goals'],
  ['/shooting/xg-xa', 'team=club&period=season%3A2025%2F26&stat=npxg'],
  ['/shooting/xg-xa', 'team=international&stat=xa'],
  ['/coverage', 'team=international&period=year%3A2025'],
  ['/coverage', 'team=club&competition=La+Liga'],
  ['/dribbles', 'team=club&season=2025%2F26'],
  ['/passing', 'team=club&source=pitchapi'],
  ['/movement', 'fixture=314'],
  ['/chance-creation', 'team=club&player=raphinha'],
  ['/chance-creation', 'view=map&team=club&player=raphinha'],
  ['/chance-creation', 'view=finishing&team=spain'],
  ['/chance-creation', 'view=quality&team=club&player=raphinha'],
  ['/chance-creation', 'view=big&team=club'],
  ['/chance-creation', 'view=keepers&keeper=389050'],
  ['/chance-creation', 'view=scatter&minimum=10'],
  ['/chance-creation', 'view=assists&pass=cross&finish=header'],
  ['/chance-creation', 'view=network&player=raphinha'],
  ['/chance-creation', 'view=zones&team=spain'],
  ['/chance-creation', 'view=expected&team=club'],
  ['/chance-creation', 'view=expected&player=raphinha'],
  ['/chemistry', 'competition=wc&partner=150562676&direction=sent'],
  ['/pitch-maps', 'fixture=246&metric=losses'],
  ['/availability', 'team=club&season=2025-26'],
  ['/chemistry', 'partner=250096309'],
  ['/attacking-threat', 'team=club&season=2026-27&metric=shots&window=10'],
  ['/shooting/shot-map', 'team=club&period=season%3A2024%2F25&fixture=249&view=goal&part=left&goals=1'],
  ['/shooting/goalkeepers', 'keeper=1187702'],
  ['/chemistry/goal-combinations', 'partner=614834'],
  ['/chemistry/goal-combinations', 'partner=696679&direction=from-yamal'],
  ['/on-off', 'role=sub&entry=behind'],
  ['/shooting/shot-map', 'provider=365scores'],
  ['/big-games/clutch', 'state=behind&type=goal'],
  ['/shooting/evolution', 'team=club&from=2024-25&to=2025-26'],
  ['/passing/line-breaking', 'fixture=322'],
  ['/pitch-maps', 'fixture=246&metric=delivery'],
  ['/pitch-maps', 'fixture=246&metric=reception'],
  ['/pitch-maps', 'fixture=246&metric=attempts'],
  ['/finishing', 'team=club&season=2025-26&window=5'],
  ['/speed', 'competition=euro&metric=sprints'],
  ['/fouls-drawn', 'min=90&opponent=real-madrid'],
  ['/shooting', 'team=club&stat=accuracy'],
  ['/playmaking', 'team=international&stat=crosses'],
]) {
  for (const [lang, target] of Object.entries(pages.get(path).translations)) {
    const url = target + '?' + query;
    const body = await filteredPage(url);
    const links = attributes(body, 'a').map(a => a.href);
    if (path === '/chance-creation' && query.startsWith('view=')) {
      const view = new URLSearchParams(query).get('view');
      assert.ok(body.includes('data-yv-chance-view="' + view + '"'), url + ' selected report');
      const preview = attributes(body, 'meta').find(tag => tag.property === 'og:image');
      assert.equal(new URL(preview.content.replaceAll('&amp;', '&')).searchParams.get('view'), view);
    } else if (path === '/fouls-drawn') {
      const target = links.find(href => href?.startsWith(archives[lang] + '?'));
      assert.ok(target, url + ' localized archive');
      const query = new URL(target.replaceAll('&amp;', '&'), base).searchParams;
      assert.equal(query.get('q'), 'Real Madrid', url + ' selected opponent');
      assert.equal(query.get('competition'), 'La Liga', url + ' competition');
    } else {
      assert.ok(links.some(href => href?.startsWith(archives[lang] + '/')), url + ' localized matches');
    }
    if (path === '/coverage') checkCoverage(body, url);
    if (path === '/calendar') {
      assert.match(body, /data-calendar-year="2024"/);
      assert.match(body, /data-calendar-stat="minutes"/);
      assert.match(body, /data-match-id="192"/);
    }
    if (chartRoutes.has(path) || path === '/stat-cards') {
      const og = attributes(body, 'meta').find(m => m.property === 'og:image');
      const image = new URL(og.content.replaceAll('&amp;', '&'));
      await checkPreview(image.pathname + image.search);
    }
  }
}

const countries = { en: 'England', es: 'Inglaterra', fr: 'Angleterre', 'pt-BR': 'Inglaterra', ca: 'Anglaterra' };
for (const query of ['view=ranked&top=20&q=', 'view=knockout&round=semi-finals-onward']) {
  let reference;
  for (const [lang, path] of Object.entries(bigGames)) {
    const filters = query.endsWith('&q=') ? query + countries[lang] : query;
    const body = await filteredPage(path + '?' + filters);
    const prefix = archives[lang] + '/';
    const ids = attributes(body, 'a').map(a => a.href).filter(href => href?.startsWith(prefix)).map(href => href.slice(prefix.length));
    assert.ok(ids.length > 0, 'no matches for ' + path + '?' + filters);
    reference ??= ids;
    assert.deepEqual(ids, reference, path + ' ' + filters);
  }
}

const comparisons = {
  messi: 'Lionel Messi',
  ronaldo: 'Cristiano Ronaldo',
  'messi-vs-ronaldo': 'Lionel Messi vs Cristiano Ronaldo',
};
for (const [rival, name] of Object.entries(comparisons)) for (const query of ['mode=age&at=6575&stat=assists', 'mode=games&team=club&at=100&stat=goals']) {
  const tables = [];
  for (const [lang, path] of Object.entries(pages.get('/yamal-vs-' + rival).translations)) {
    const body = await filteredPage(path + '?' + query + '&utm_source=statcard&utm_medium=share');
    const tags = attributes(body, 'meta');
    const property = key => tags.find(tag => tag.property === key)?.content?.replaceAll('&amp;', '&');
    const preview = new URL(property('og:image'));
    await checkPreview(preview.pathname + preview.search);
    const heading = body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]*>/g, '');
    assert.equal(heading, 'Lamine Yamal vs ' + name, path);
    const table = body.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i)?.[1] ?? '';
    const values = Array.from(table.matchAll(/<td\b[^>]*>([^<]+)<\/td>/gi), ([, value]) => {
      if (value === '—') return null;
      const digits = value.replace(/[\s\u202f\u00a0]/g, '');
      const number = Number(lang === 'en' ? digits.replaceAll(',', '') : digits.replaceAll('.', '').replace(',', '.'));
      assert.ok(Number.isFinite(number), path + ' stat: ' + value);
      return number;
    });
    const columns = rival === 'messi-vs-ronaldo' ? 3 : 2;
    assert.equal(values.length, columns * 8, path + ' comparison stats');
    if (query.includes('mode=games')) assert.deepEqual(values.slice(0, columns), Array(columns).fill(100));
    const offset = (query.includes('stat=goals') ? 2 : 3) * columns;
    ['Lamine Yamal', ...name.split(' vs ')].forEach((player, i) => {
      assert.ok(property('og:description').includes(player + ' ' + (values[offset + i] ?? '—')), path + ' preview ' + player);
    });
    tables.push(values);
  }
  for (const table of tables.slice(1)) assert.deepEqual(table, tables[0], rival + ' ' + query);
}
console.log('SEO verified:', paths.length, 'sitemap URLs,', titles.length, 'page metadata checks,',
  archiveRows.length, 'unique paginated match links,', seasons.length, 'season pages, robots and filter canonicals.');
