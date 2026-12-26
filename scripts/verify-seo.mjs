import assert from 'node:assert/strict';

const canonicalOrigin = 'https://www.yamalverse.com';
const base = new URL(process.argv[2] ?? 'http://localhost:3000');
const matchups = new Map([
  ['/opponents/real-madrid', 'Real Madrid'],
  ['/opponents/atletico-madrid', 'Atlético Madrid'],
  ['/opponents/psg', 'PSG'],
  ['/opponents/bayern-munich', 'Bayern Munich'],
  ['/opponents/france', 'France'],
]);
const records = ['/finals', '/knockouts', '/champions-league', '/la-liga', '/copa-del-rey', '/spanish-super-cup', '/world-cup', '/euros', '/nations-league'];
const articles = ['/insights/finals', '/insights/champions-league-knockouts', '/insights/el-clasico'];
const priorityPaths = [...records, ...articles, '/competitions', '/insights', '/', '/opponents', '/big-games', '/per90', '/records', '/methodology', '/honours', ...matchups.keys()];
const socialImage = `${canonicalOrigin}/og-image.jpeg`;
const chartRoutes = new Map([
  ['/playmaking', '/playmaking/chart'], ['/big-games', '/big-games-preview'],
  ['/passing', '/passing/chart'],
  ['/shooting', '/shooting/chart'], ['/fouls-drawn', '/fouls-drawn/chart'],
]);
const recordTranslations = new Map([
  ['/opponents/real-madrid', '/es/rivales/real-madrid'],
  ['/opponents/atletico-madrid', '/es/rivales/atletico-madrid'],
  ['/opponents/psg', '/es/rivales/psg'],
  ['/opponents/bayern-munich', '/es/rivales/bayern-munich'],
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
  ['/', '/es'], ['/matches', '/es/partidos'], ['/opponents', '/es/rivales'],
  ['/honours', '/es/palmares'], ['/seasons', '/es/temporadas'],
  ['/methodology', '/es/metodologia'],
  ['/playmaking', '/es/creacion-de-juego'],
  ['/passing', '/es/pases'],
  ['/shooting', '/es/remates'],
  ['/fouls-drawn', '/es/faltas-recibidas'],
  ['/big-games', '/es/grandes-partidos'], ['/yamal-vs-messi', '/es/yamal-vs-messi'],
  ['/yamal-vs-ronaldo', '/es/yamal-vs-ronaldo'],
  ['/yamal-vs-messi-vs-ronaldo', '/es/yamal-vs-messi-vs-ronaldo'],
]);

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
  if (!/^\/(matches|es\/partidos)\?page=\d+$/.test(path)) canonicalUrl.search = '';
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
  const spanish = canonicalUrl.pathname === '/es' || canonicalUrl.pathname.startsWith('/es/');
  const lang = spanish ? 'es' : 'en';
  assert.equal(attributes(html, 'html')[0].lang, lang, path + ' language');
  const pair = [...localized].find(([en, es]) => canonicalUrl.pathname === en || canonicalUrl.pathname === es);
  const chart = chartRoutes.get(pair?.[0]);
  if (!comparison && !chart) assert.equal(new URL(meta('og:url')).href, canonicalUrl.href, `${path} Open Graph URL`);
  if (pair) {
    const urls = links.filter(l => l.rel === 'alternate').map(l => [l.hrefLang ?? l.hreflang, l.href]);
    const languages = new Map(urls);
    for (const [language, target] of [['en', pair[0]], ['es', pair[1]], ['x-default', pair[0]]]) {
      assert.equal(new URL(languages.get(language)).href, canonicalOrigin + target + canonicalUrl.search, path + ' alternate ' + language);
    }
  }
  const match = canonicalUrl.pathname.match(/^\/(?:matches|es\/partidos)\/(\d+)$/);
  if (match) {
    const expected = canonicalOrigin + '/cards/match/' + match[1] + '/' + lang + '-preview.png';
    assert.equal(meta('og:image'), expected, path);
    assert.equal(meta('twitter:image'), expected, path);
    assert.equal(meta('og:image:width'), '1200');
    assert.equal(meta('og:image:height'), '630');
    assert.match(meta('og:image:alt'), /Lamine Yamal/);
  } else if (chart) {
    const image = new URL(meta('og:image'));
    const record = new URL(meta('og:url'));
    assert.equal(image.origin + image.pathname, canonicalOrigin + chart, path);
    assert.equal(record.origin + record.pathname, canonicalUrl.href, path);
    assert.equal(image.searchParams.get('locale'), lang, path);
    assert.equal(meta('twitter:image'), image.href, path);
    assert.equal(meta('og:image:width'), '1200', path);
    assert.equal(meta('og:image:height'), '630', path);
    assert.ok(meta('og:image:alt')?.trim(), path + ' image alt');
    const expected = new URL(path, canonicalOrigin).searchParams;
    for (const key of ['page', 'utm_source', 'utm_medium']) expected.delete(key);
    image.searchParams.delete('locale');
    for (const actual of [image.searchParams, record.searchParams]) {
      assert.deepEqual([...actual].sort(), [...expected].sort(), path + ' shared filters');
    }
  } else if (comparison) {
    const incoming = new URL(path, canonicalOrigin).searchParams;
    const image = new URL(meta('og:image'));
    assert.equal(image.origin + image.pathname, canonicalOrigin + '/comparison-preview');
    const params = image.searchParams;
    assert.equal(params.get('locale'), lang);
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

  if (!chart && priorityPaths.includes(pair?.[0] ?? canonicalUrl.pathname)) {
    assert.equal(meta('og:description'), meta('description'), `${path} Open Graph description`);
    assert.equal(meta('twitter:description'), meta('description'), `${path} Twitter description`);
    assert.equal(meta('twitter:image'), socialImage, `${path} Twitter image`);
  }
  return title;
}

const [sitemap, robots] = await Promise.all([get('/sitemap.xml'), get('/robots.txt')]);
assert.ok(robots.split(/\r?\n/).includes(`Sitemap: ${canonicalOrigin}/sitemap.xml`), 'robots sitemap URL');
assert.doesNotMatch(sitemap, /<lastmod>/i, 'no unverified sitemap timestamps');
const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, location]) => new URL(location));
assert.equal(new Set(urls.map(({ href }) => href)).size, urls.length, 'unique sitemap URLs');
const paths = urls.map((url) => {
  assert.equal(url.href, `${canonicalOrigin}${url.pathname}`, 'canonical sitemap URL');
  return url.pathname;
});
for (const path of priorityPaths) assert.ok(paths.includes(path), `sitemap includes ${path}`);

const titles = [];
const details = paths.filter(path => /^\/matches\/\d+$/.test(path));
assert.ok(details.length > 0, 'no match detail URLs in sitemap');
const seasons = paths.filter(path => path.startsWith('/seasons/'));
for (const path of details) localized.set(path, path.replace('/matches/', '/es/partidos/'));
for (const path of seasons) localized.set(path, path.replace('/seasons/', '/es/temporadas/'));
for (const path of localized.values()) assert.ok(paths.includes(path), 'missing translation: ' + path);
for (const path of localized.keys()) assert.ok(paths.includes(path), 'missing original: ' + path);
assert.ok(seasons.some(path => path.includes('spain-')) && seasons.some(path => path.startsWith('/seasons/20')));
const samples = new Set([details[0], details.at(-1), details[Math.floor(details.length / 2)]]);
const archiveRows = [];
const summaries = new Map();
const coverage = new Map();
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
const spanishDetails = details.map(path => localized.get(path));
for (const path of paths) {
  if (details.includes(path) && !samples.has(path) && !process.argv.includes('--all-matches')) continue;
  if (spanishDetails.includes(path) && !samples.has(path.replace('/es/partidos/', '/matches/')) && !process.argv.includes('--all-matches')) continue;
  const html = await get(path);
  titles.push(checkPage(path, html));
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  if (path === '/es/competiciones' || path === '/es/rivales') {
    const links = attributes(body, 'a').map(link => link.href);
    for (const key of path === '/es/competiciones' ? records : matchups.keys()) {
      assert.ok(links.includes(localized.get(key)), path + ' missing ' + key);
    }
  }
  if (path === '/es/rivales/real-madrid') {
    assert.match(titles.at(-1), /El Clásico/);
    assert.match(body, /Filtrar partidos del Clásico/);
  }
  if (path.startsWith('/es/rivales/')) {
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
    const counts = Array.from(section.replaceAll('<!-- -->', '').matchAll(/<dd\b[^>]*><span[^>]*>(\d+) \/ (\d+)<\/span>[\s\S]*?<strong[^>]*>([\d.,]+)%<\/strong>/g),
      ([, n, total, pct]) => {
        assert.ok(Number(total) > 0 && Number(n) <= Number(total));
        assert.equal(Number(pct.replace(',', '.')), Math.round(1000 * Number(n) / Number(total)) / 10);
        return [Number(n), Number(total)];
      });
    assert.equal(counts.length, 16);
    coverage.set(path, counts);
  }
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
  if (details.includes(path)) assert.match(body, /aria-label="Related records"/);
  if (details.includes(path) || spanishDetails.includes(path)) assert.match(body, /aria-haspopup="dialog"/);
  if (path === '/matches' || path === '/es/partidos') {
    const expected = path === '/matches' ? details : spanishDetails;
    const rows = path === '/matches' ? archiveRows : [];
    let archive = body;
    let page = 1;
    while (true) {
      const links = attributes(archive, 'a');
      const matches = links.map(l => l.href).filter(href => href?.startsWith(path + '/') && /^\d+$/.test(href.slice(path.length + 1)));
      assert.ok(matches.length > 0, 'missing SSR match links');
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
  if (path === '/' || path === '/es') {
    const links = attributes(body, 'a').map(link => link.href);
    const prefix = path === '/' ? '' : '/es';
    for (const target of ['/yamal-vs-messi', '/yamal-vs-ronaldo', '/yamal-vs-messi-vs-ronaldo']) {
      assert.ok(links.includes(prefix + target), prefix + target);
    }
    if (prefix) for (const target of ['/es/grandes-partidos', '/es/competiciones']) assert.ok(links.includes(target), target);
  }
  if (path === '/es/grandes-partidos') {
    assert.match(body, /<h1[^>]*>Lamine Yamal en grandes partidos<\/h1>/i);
    assert.match(body, /href="\/es\/partidos\/\d+"/);
    assert.match(body, /Valoración:\s*<\/span>\s*<span[^>]*>\d/);
  }
  if (path === '/big-games' || path === '/es/grandes-partidos') {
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
await get('/seasons/unknown-season', 404);
await get('/matches?page=999999', 404);
await get('/es/partidos?page=999999', 404);
await get('/cards/match/0/en-preview.png', 404);
await get('/cards/match/123/en-unknown.png', 404);
async function checkPreview(path) {
  const png = await fetch(new URL(path, base), { redirect: 'error', signal: AbortSignal.timeout(20000) });
  assert.equal(png.status, 200);
  assert.equal(png.headers.get('content-type'), 'image/png');
  const bytes = Buffer.from(await png.arrayBuffer());
  assert.equal(bytes.readUInt32BE(0), 0x89504e47);
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
}
for (const lang of ['es', 'en']) {
  const id = details[0].split('/').at(-1);
  await checkPreview('/cards/match/' + id + '/' + lang + '-preview.png');
}
await get('/comparison-preview?locale=en&rival=both&stat=fake', 400);
checkPage('/matches?q=Spain', await get('/matches?q=Spain'));

async function filteredPage(path) {
  const html = await get(path);
  checkPage(path, html);
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

for (const [path, filters] of [
  ['/playmaking', 'team=club&period=season%3A2024%2F25&stat=assists&top=15&mode=total'],
  ['/es/creacion-de-juego', 'team=international&stat=crosses'],
  ['/passing', 'team=club&period=season%3A2025%2F26&competition=La+Liga&source=pitchapi'],
  ['/es/pases', 'team=international&period=year%3A2024&source=archive'],
  ['/shooting', 'team=club&period=season%3A2024%2F25&competition=La+Liga&stat=accuracy'],
  ['/es/remates', 'team=international&stat=accuracy'],
  ['/fouls-drawn', 'min=90&opponent=real-madrid'],
  ['/es/faltas-recibidas', 'team=international&period=year%3A2024&min=90'],
  ['/big-games', 'team=club&view=ranked&top=15'],
  ['/es/grandes-partidos', 'team=international&view=knockout&round=finals'],
]) {
  const body = await filteredPage(path + '?' + filters + '&utm_source=statcard&utm_medium=share');
  const preview = attributes(body, 'meta').find(tag => tag.property === 'og:image');
  const image = new URL(preview.content.replaceAll('&amp;', '&'));
  await checkPreview(image.pathname + image.search);
}

for (const [en, es] of [
  ['view=ranked&top=20&q=England', 'view=ranked&top=20&q=Inglaterra'],
  ['view=knockout&round=semi-finals-onward', 'view=knockout&round=semi-finals-onward'],
]) {
  const matchIds = (body, prefix) => attributes(body, 'a').map(a => a.href)
    .filter(href => href?.startsWith(prefix)).map(href => href.slice(prefix.length));
  const english = matchIds(await filteredPage('/big-games?' + en), '/matches/');
  assert.ok(english.length > 0, 'no matches for ' + en);
  assert.deepEqual(matchIds(await filteredPage('/es/grandes-partidos?' + es), '/es/partidos/'), english, es);
}

const comparisons = {
  messi: 'Lionel Messi',
  ronaldo: 'Cristiano Ronaldo',
  'messi-vs-ronaldo': 'Lionel Messi vs Cristiano Ronaldo',
};
for (const [rival, name] of Object.entries(comparisons)) for (const query of ['mode=age&at=6575&stat=assists', 'mode=games&team=club&at=100&stat=goals']) {
  const tables = [];
  for (const path of ['/yamal-vs-' + rival, '/es/yamal-vs-' + rival]) {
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
      const number = Number(path.startsWith('/es') ? value.replaceAll('.', '').replace(',', '.') : value.replaceAll(',', ''));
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
  assert.deepEqual(tables[0], tables[1], query);
}
console.log('SEO verified:', paths.length, 'sitemap URLs,', titles.length, 'page metadata checks,',
  archiveRows.length, 'unique paginated match links,', seasons.length, 'season pages, robots and filter canonicals.');
