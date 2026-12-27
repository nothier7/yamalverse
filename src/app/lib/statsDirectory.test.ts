import assert from 'node:assert/strict';
import test from 'node:test';
import { canonicalPath, localizedPath, siteLanguages, siteLanguage } from './siteLanguages.ts';
import { reportLinks } from './reportLinks.ts';
import { statsDirectory } from './statsDirectory.ts';
import { directoryRoster } from './statsDirectoryRoster.ts';
import { OPPONENT_PROFILES } from './opponents.ts';
import { COMPETITIONS } from './competitionRecords.ts';
import { teamName, competitionName } from './footballNames.ts';

const original = [
  '/studio', '/chart-builder', '/young-stars', '/top-right-lamine', '/yamal-vs-messi-vs-ronaldo',
  '/yamal-vs-messi', '/yamal-vs-ronaldo', '/progression', '/seasons',
  '/opponents', '/calendar', '/stat-cards', '/big-games',
  '/playmaking', '/defense', '/passing', '/speed',
  '/pitch-maps', '/movement', '/availability', '/chemistry',
  '/attacking-threat', '/shooting/shot-map', '/shooting/goalkeepers', '/chemistry/goal-combinations',
  '/shooting/evolution', '/passing/line-breaking', '/finishing', '/shooting',
  '/shooting/xg-xa', '/fouls-drawn', '/finals', '/knockouts',
  '/competitions', '/club', '/international', '/per90',
  '/dribbles', '/motm',
];
const links = (locale: typeof siteLanguages[number], query = '') =>
  statsDirectory(locale, query).flatMap(group => group.items.map(item => item.href));

for (const lang of siteLanguages) {
  test('goalkeeper rivalry shortcuts stay in ' + lang, () => {
    assert.equal(links(lang, 'Yamal vs Courtois')[0], localizedPath('/shooting/goalkeepers/thibaut-courtois', lang));
    assert.equal(links(lang, 'Unai Simon')[0], localizedPath('/shooting/goalkeepers/unai-simon', lang));
  });
  test('stats explorer links are unique and stay in ' + lang, () => {
    const hrefs = links(lang);
    assert.equal(hrefs.length, new Set(hrefs).size);
    assert.equal(statsDirectory(lang).length, 6);
    assert.equal(canonicalPath(localizedPath('/stats', lang) ?? ''), '/stats');
    assert.deepEqual(links(lang, '  '), hrefs);
    assert.deepEqual(links(lang, 'zzzzzzz'), []);
    const prior = lang === 'en' ? original : lang === 'es'
      ? original.map(path => localizedPath(path, lang)).filter(path => path !== null)
      : reportLinks(lang).items.map(item => item.href);
    for (const href of prior) assert.ok(hrefs.includes(href), href);
    for (const href of hrefs) {
      assert.equal(siteLanguage(href), lang);
      assert.equal(localizedPath(canonicalPath(href), lang), href);
    }
    for (const route of ['/big-games/clutch', '/on-off', '/chemistry/goal-combinations', '/matches', '/defense']) {
      assert.ok(hrefs.some(href => canonicalPath(href) === route), route);
    }
    assert.deepEqual(links(lang, '  cr7  messi ').map(canonicalPath), ['/yamal-vs-messi-vs-ronaldo']);
    assert.deepEqual(links(lang, 'xG xa').map(canonicalPath), ['/shooting/xg-xa']);
  });

  test('direct links, accents and explicit English fallbacks in ' + lang, () => {
    const top = (query: string) => statsDirectory(lang, query, directoryRoster)[0]?.items[0];
    const check = (query: string, path: string, params?: Record<string, string>) => {
      const local = localizedPath(path, lang);
      const result = top(query);
      assert.equal(result?.href, (local ?? path) + (params ? '?' + new URLSearchParams(params) : ''), query);
      assert.equal(!!result.englishOnly, !local, query);
    };
    assert.deepEqual(statsDirectory(lang, '', directoryRoster), statsDirectory(lang));
    for (const p of OPPONENT_PROFILES) check(teamName(p.name, lang), '/opponents/' + p.slug);
    for (const name of directoryRoster.opponents) check(teamName(name, lang), '/matches', { q: name });
    for (const [partner, name] of directoryRoster.partners) check(name, '/chemistry/goal-combinations', { partner });
    for (const c of COMPETITIONS) check(competitionName(c.key, lang), '/' + c.slug);
    check('Yamal vs Real Madrid', '/opponents/real-madrid');
    check('El Clasico', '/opponents/real-madrid');
    check('atletico', '/opponents/atletico-madrid');
    check('athletic bilbao', '/opponents/athletic-club');
    check('Raphinha', '/chemistry/goal-combinations', { partner: '696679' });
    check('fermin lopez', '/chemistry/goal-combinations', { partner: '1404415' });
    check('UCL', '/champions-league');
    check('on/off', '/on-off');
    check('Messi', '/yamal-vs-messi');
    check('cr7', '/yamal-vs-ronaldo');
    const late = { en: 'late goals', es: 'goles tardios', fr: 'buts tardifs', pt: 'gols tardios', ca: 'gols tardans' };
    check(late[lang], '/big-games/clutch', { type: 'goal', late: '1' });
    assert.equal(top('Raphinha?partner=unverified'), undefined);
  });
}

test('search works across accents, plural terms and common football aliases', () => {
  assert.ok(links('es', 'quimica').includes('/es/quimica'));
  assert.ok(links('pt', 'criacao').includes('/pt/criacao'));
  assert.ok(links('fr', 'AFFINITES').includes('/fr/affinites'));
  assert.ok(links('ca', 'evolucio').includes('/ca/xuts/evolucio'));
  assert.ok(links('en', 'assists').includes('/chemistry/goal-combinations'));
  assert.ok(links('en', 'barça').includes('/club'));
  assert.ok(links('es', 'asistencias').includes('/es/quimica/combinaciones-de-gol'));
});

test('Enter targets the exact report before matches on its category heading', () => {
  assert.equal(links('en', 'passing')[0], '/passing');
  assert.equal(links('en', 'Opponents')[0], '/opponents');
  assert.equal(links('es', 'rivales')[0], '/es/rivales');
});
