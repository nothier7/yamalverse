import assert from 'node:assert/strict';
import test from 'node:test';
import { languageHref } from './locale.ts';
import { engagementSurface } from './engagement.ts';
import { reportLinks } from './reportLinks.ts';
import { canonicalPath, isSiteLanguage, ogAlternates, ogLocale, siteLanguages, localizedPath, siteAlternates, siteLanguage } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';

test('all defense languages round trip, preserve filters and exclude unrelated parameters', () => {
  const query = 'team=club&stat=blocks&mode=per90';
  for (const [lang, path] of [['en','/defense'], ['es','/es/defensa'], ['fr','/fr/defense'],
    ['pt','/pt/defesa'], ['ca','/ca/defensa']] as const) {
    assert.equal(canonicalPath(path + '?' + query), '/defense');
    assert.equal(localizedPath('/defense', lang), path);
    assert.equal(siteLanguage(path), lang);
    assert.equal(languageHref(path, new URLSearchParams(query + '&utm_source=x&other=y')), path + '?' + query);
    const info = siteAlternates('/defense', lang);
    assert.equal(info.canonical, path);
    assert.equal(info.languages.en, SITE_ORIGIN + '/defense');
    assert.equal(Object.keys(info.languages).length, 6);
  }
});

test('all report links round trip across languages without leaking tracking parameters', () => {
  for (const lang of ['fr','pt','ca'] as const) {
    const { items } = reportLinks(lang);
    assert.equal(new Set(items.map(item => item.href)).size, 30);
    for (const item of items) {
      const path = canonicalPath(item.href);
      const queries = new Map([
        ['/on-off', 'team=club&role=sub&entry=behind'],
        ['/big-games/clutch', 'state=behind&type=assist&late=1'],
        ['/calendar', 'year=2025&team=international&stat=minutes'],
        ['/speed', 'competition=ucl&metric=sprints&period=2024-25'],
        ['/pitch-maps', 'fixture=246&metric=losses'],
        ['/movement', 'fixture=314'],
        ['/chemistry', 'competition=wc&partner=150562676&direction=sent'],
        ['/teammates', 'view=pitch&team=club&period=2025%2F26&partner=250465'],
        ['/chance-creation', 'team=club&period=2025-26&competition=La+Liga&sort=goals&player=raphinha'],
        ['/attacking-threat', 'team=club&season=2026-27&metric=shots&window=5'],
        ['/finishing', 'team=club&season=2025-26&window=5'],
        ['/availability', 'team=club&season=2025-26&view=missed'],
        ['/stat-cards', 'match=135&format=story&style=paper&stats=goals.assists'],
        ['/shooting/xg-xa', 'team=international&period=year%3A2025&stat=xa'],
        ['/shooting/shot-map', 'team=club&period=season%3A2024%2F25&fixture=249&view=goal&part=left&goals=1&provider=fotmob'],
        ['/shooting/goalkeepers', 'keeper=1187702'],
        ['/chemistry/goal-combinations', 'partner=696679&direction=from-yamal'],
        ['/shooting/evolution', 'team=club&from=2024-25&to=2025-26'],
        ['/passing/line-breaking', 'fixture=322'],
        ['/coverage', 'team=international&period=year%3A2025&competition=WCQ'],
        ['/dribbles', 'team=club&competition=La+Liga&season=2025%2F26&page=2'],
        ['/passing', 'team=club&source=archive'], ['/shooting', 'team=club&stat=accuracy'],
        ['/playmaking', 'team=club&stat=assists&top=15&mode=total'],
        ['/fouls-drawn', 'team=club&min=90&opponent=real-madrid'],
      ]);
      const query = queries.get(path) ?? (path === '/top-right-lamine' ? 'season=2025&chart=radar&pair=shots&league=La+Liga&minutes=450&group=attackers&mode=totals&pin=p_other'
        : path === '/big-games' ? 'team=club&top=15&view=ranked' : 'mode=games&team=club&stat=goals&at=100');
      assert.equal(siteLanguage(item.href), lang);
      const group = path === '/on-off' ? 'availability' : path === '/teammates' ? 'chemistry'
        : path === '/chance-creation' ? 'playmaking' : path.split('/')[1];
      assert.equal(engagementSurface(item.href), group);
      for (const language of siteLanguages) {
        const href = localizedPath(path, language);
        assert.ok(href);
        assert.equal(languageHref(href, new URLSearchParams(query + '&utm_source=bad')), href + '?' + query);
        assert.equal(canonicalPath(href), path);
        assert.equal(ogAlternates(language).length, 4);
        assert.ok(!ogAlternates(language).includes(ogLocale[language]));
      }
    }
  }
  for (const invalid of ['pt-BR', 'de', '', undefined, 'constructor']) assert.equal(isSiteLanguage(invalid), false);
});

test('partial translations never claim an unrelated route as an alternate', () => {
  assert.equal(localizedPath('/honours', 'ca'), null);
  assert.equal(localizedPath('/matches/141/preview', 'pt'), null);
  assert.equal(canonicalPath('/fr/matchs/141/'), '/matches/141');
  assert.equal(canonicalPath('/ca/partits/abc'), '/ca/partits/abc');
  assert.equal(siteLanguage('/france'), 'en');
});
