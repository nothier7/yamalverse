import assert from 'node:assert/strict';
import test from 'node:test';
import { competitionEs, dateEs, englishPath, languageHref, localeAlternates, roundEs, spanishPath, teamEs } from './locale.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import { RECORDS } from './competitionRecords.ts';
import { OPPONENT_PROFILES } from './opponents.ts';

test('language links pair only translated pages and preserve specific records and archive pages', () => {
  for (const [en, es] of [
    ['/', '/es'], ['/honours', '/es/palmares'], ['/opponents', '/es/rivales'],
    ['/matches', '/es/partidos'], ['/matches?page=11', '/es/partidos?page=11'],
    ['/methodology', '/es/metodologia'],
    ['/dribbles','/es/regates'], ['/coverage','/es/cobertura'],
    ['/playmaking', '/es/creacion-de-juego'],
    ['/passing', '/es/pases'],
    ['/shooting', '/es/remates'], ['/shooting/xg-xa', '/es/remates/xg-xa'],
    ['/fouls-drawn', '/es/faltas-recibidas'],
    ['/big-games', '/es/grandes-partidos'], ['/yamal-vs-messi', '/es/yamal-vs-messi'],
    ['/top-right-lamine', '/es/top-right-lamine'],
    ['/yamal-vs-ronaldo', '/es/yamal-vs-ronaldo'],
    ['/yamal-vs-messi-vs-ronaldo', '/es/yamal-vs-messi-vs-ronaldo'],
    ['/matches/188', '/es/partidos/188'], ['/seasons', '/es/temporadas'],
    ['/seasons/spain-2025', '/es/temporadas/spain-2025'], ['/seasons/2024-25', '/es/temporadas/2024-25'],
  ]) {
    assert.equal(spanishPath(en), es);
    assert.equal(englishPath(es), en);
    const languages = { en: SITE_ORIGIN + en, es: SITE_ORIGIN + es, 'x-default': SITE_ORIGIN + en };
    if (en === '/' || en.startsWith('/matches')) {
      const rest = en === '/' ? '' : en.slice('/matches'.length);
      Object.assign(languages, {
        fr: SITE_ORIGIN + '/fr' + (en === '/' ? '' : '/matchs' + rest),
        'pt-BR': SITE_ORIGIN + '/pt' + (en === '/' ? '' : '/jogos' + rest),
        ca: SITE_ORIGIN + '/ca' + (en === '/' ? '' : '/partits' + rest),
      });
    }
    const reports = new Map([
      ['/passing', ['passes', 'passes', 'passades']], ['/playmaking', ['creation', 'criacao', 'creacio']],
      ['/shooting/xg-xa', ['tirs/xg-xa', 'finalizacoes/xg-xa', 'xuts/xg-xa']],
      ['/shooting', ['tirs', 'finalizacoes', 'xuts']], ['/fouls-drawn', ['fautes-subies', 'faltas-sofridas', 'faltes-rebudes']],
      ['/coverage', ['couverture', 'cobertura', 'cobertura']], ['/dribbles', ['dribbles', 'dribles', 'regats']],
    ]);
    const slugs = reports.get(en);
    if (slugs) Object.assign(languages, {
      fr: SITE_ORIGIN + '/fr/' + slugs[0], 'pt-BR': SITE_ORIGIN + '/pt/' + slugs[1], ca: SITE_ORIGIN + '/ca/' + slugs[2],
    });
    if (en === '/big-games') {
      Object.assign(languages, { fr: SITE_ORIGIN + '/fr/grands-matchs', 'pt-BR': SITE_ORIGIN + '/pt/grandes-jogos',
        ca: SITE_ORIGIN + '/ca/grans-partits' });
    } else if (en === '/top-right-lamine' || en.startsWith('/yamal-vs-')) {
      Object.assign(languages, { fr: SITE_ORIGIN + '/fr' + en, 'pt-BR': SITE_ORIGIN + '/pt' + en, ca: SITE_ORIGIN + '/ca' + en });
    }
    assert.deepEqual(localeAlternates(en, 'en'), { canonical: en, languages });
    assert.deepEqual(localeAlternates(en, 'es'), { canonical: es, languages });
  }
  const filter = '?team=club&competition=Champions+Lg&season=2024%2F25';
  assert.equal(spanishPath('/matches' + filter), '/es/partidos' + filter);
  assert.equal(englishPath('/es/partidos' + filter), '/matches' + filter);
  for (const path of ['/opponents/unlisted', '/insights', '/matches/1/image', '/seasons/fake']) {
    assert.equal(spanishPath(path), null);
  }
  assert.equal(englishPath('/es/partidos-no'), null);
});

test('every opponent and competition maps to a unique Spanish page with reciprocal alternates', () => {
  const paths = [
    '/competitions', ...RECORDS.map(page => '/' + page.slug),
    ...OPPONENT_PROFILES.map(profile => '/opponents/' + profile.slug),
  ];
  const spanish = new Set<string>();
  for (const en of paths) {
    const es = spanishPath(en);
    assert.ok(es && es.startsWith('/es/'));
    assert.equal(englishPath(es), en);
    assert.deepEqual(localeAlternates(en, 'es').languages, localeAlternates(en, 'en').languages);
    spanish.add(es);
  }
  assert.equal(spanish.size, paths.length);
  assert.equal(englishPath('/es/rivales/france'), null);
  assert.equal(englishPath('/es/rivales/francia'), '/opponents/france');
  assert.equal(englishPath('/es/finales/otro'), null);
});

test('language switch carries only the current page’s view, not tracking or unrelated settings', () => {
  for (const [path, query] of [
    ['/big-games', 'team=club&period=season%3A2024%2F25&q=Atl%C3%A9tico&round=finals&top=20&view=ranked&page=2'],
    ['/playmaking', 'team=club&period=season%3A2024%2F25&stat=assists&top=15&mode=total'],
    ['/passing', 'team=club&period=season%3A2025%2F26&competition=La+Liga&source=pitchapi'],
    ['/shooting', 'team=club&period=season%3A2024%2F25&competition=La+Liga&stat=accuracy'],
    ['/fouls-drawn', 'team=club&period=season%3A2024%2F25&competition=all&min=90&opponent=real-madrid'],
    ['/yamal-vs-messi', 'mode=games&team=club&stat=goals&at=100'],
    ['/yamal-vs-ronaldo', 'mode=games&team=club&stat=goals&at=100'],
    ['/yamal-vs-messi-vs-ronaldo', 'mode=games&team=club&stat=goals&at=100'],
    ['/matches', 'team=international&year=2025&q=Francia'],
    ['/opponents/real-madrid', 'stage=La+Liga'],
    ['/opponents/compare', 'left=real-madrid&right=psg&season=2025-26&stage=knockouts'],
    ['/opponents/compare', 'team=international&left=france&right=germany&year=2026'],
    ['/big-games', 'top=15&season=2026%2F27&against=2025%2F26&sample=equal'],
    ['/knockouts', 'split=Stage&group=Quarter-final'],
    ['/world-cup', 'split=Stage&group=Final&fixture=313&metric=speed'],
    ['/champions-league', 'split=Season&group=2024%2F25'],
  ]) {
    const spanish = spanishPath(path);
    assert.ok(spanish);
    const search = new URLSearchParams(query + '&utm_source=statcard&extra=drop');
    assert.equal(languageHref(spanish, search), spanish + '?' + query);
    assert.equal(languageHref(path, search), path + '?' + query);
    assert.equal(englishPath(spanish + '?' + query), path + '?' + query);
  }
  assert.equal(languageHref('/es/yamal-vs-messi', new URLSearchParams('view=ranked&q=Francia')), '/es/yamal-vs-messi');
  assert.equal(spanishPath('/big-games/other'), null);
  assert.equal(roundEs('First knockout round'), 'Primera eliminatoria');
  assert.equal(roundEs('ROUND OF 64'), 'Treintaidosavos de final');
});

test('language switches ignore repeated filters just as the server does', () => {
  const search = new URLSearchParams('mode=games&at=1&at=2');
  assert.equal(languageHref('/pt/yamal-vs-messi', search), '/pt/yamal-vs-messi?mode=games');
  assert.equal(languageHref('/fr/grands-matchs', new URLSearchParams('top=15&top=20')), '/fr/grands-matchs');
});

test('Spanish labels normalize stored variants, not missing facts or unknown names', () => {
  assert.equal(teamEs('Spain'), 'España');
  assert.equal(teamEs('Atlético Madrid'), teamEs('Atletico Madrid'));
  assert.equal(teamEs('Real Madrid'), 'Real Madrid');
  assert.equal(competitionEs('UEFA Euro'), 'Eurocopa');
  assert.equal(competitionEs('Friendlies (M)'), competitionEs('Friendly'));
  assert.equal(roundEs('Quarterfinals'), roundEs('Quarter-final'));
  assert.equal(roundEs('Group Stage\n'), 'Fase de grupos');
  assert.equal(roundEs('Matchweek 31'), 'Jornada 31');
  assert.equal(roundEs(null), '–');
  assert.equal(dateEs('invalid'), '–');
  assert.equal(dateEs('2025-01-01', 'full'), '1 de enero de 2025');
});
