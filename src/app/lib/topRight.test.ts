import assert from 'node:assert/strict';
import test from 'node:test';
import { comparePlayers, radarProfile, readView, viewQuery, type Player } from './topRight.ts';
import { languageTag, siteAlternates, siteLanguages } from './siteLanguages.ts';
import { shareUrl } from './engagement.ts';
import { topRightCopy } from './topRightCopy.ts';

function player(i: number, changes: Partial<Player> = {}): Player {
  return { id: String(i), name: 'Player ' + i, team: 'Spain', seconds: 450 * 60,
    league: "La Liga", attacking: i % 2 === 0, passes: 2, carries: 3, dribbles: i, created: i, shots: 1, goals: 0, assists: 0, ...changes };
}
const players = Array.from({ length: 60 }, (_, i) => player(i));
const view = readView(new URLSearchParams());

test('ranks unrounded per-90 values, includes cutoff ties and counts strict leaders', () => {
  const group = [...players.slice(1), player(0, {dribbles: 54, created: 54})];
  const result = comparePlayers(group, '0', view);
  assert.equal(result.x.threshold, 10.8);
  assert.ok(Math.abs(result.x.median - 30.5 / 5) < 1e-12);
  assert.equal(result.focus?.rankX, 6);
  assert.equal(result.inBox.length, 7);
  assert.equal(result.ahead.length, 5);
  const close = comparePlayers([...players, player(60, {dribbles: 59, seconds: 27001})], '60', view);
  assert.equal(close.focus?.x.toFixed(2), (59 / 5).toFixed(2));
  assert.equal(close.focus?.rankX, 2);
});

test('changes the population before ranking and never adds the focus player back in', () => {
  const filtered = comparePlayers(players, '1', {...view, attackers: true});
  assert.equal(filtered.rows.length, 30);
  assert.equal(filtered.focus, undefined);
  assert.equal(filtered.showZone, false);
  const empty = comparePlayers(players, '1', {...view, minutes: 900});
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.showZone, false);
  assert.equal(comparePlayers(players, '2', {...view, pair:'goals'}).showZone, false);
  assert.equal(comparePlayers(players, '59', {...view, totals:true}).focus?.x, 59);
});

test('radar is six percentiles against the same filtered group, equal values tie', () => {
  const data = comparePlayers(players, '59', view);
  const axes = radarProfile(data.rows, data.focus!, false);
  assert.equal(axes.length, 6);
  assert.equal(axes.find(a => a.metric === 'dribbles')?.percentile, 100);
  assert.equal(axes.find(a => a.metric === 'goals')?.percentile, 0);
});

test('share links preserve filters and pins; invalid views fall back to defaults', () => {
  const custom = {...view, attackers:true, totals:true, pair:'shots', minutes:270, pin:'p_12', chart:'radar', season:'2025', league:'La Liga'} as const;
  assert.deepEqual(readView(viewQuery(custom)),custom);
  assert.deepEqual(readView(new URLSearchParams('pair=constructor&minutes=-9&group=bad')),view);
});

test('translated charts retain the same player rankings, percentiles and share filters', () => {
  const custom = readView(new URLSearchParams('chart=radar&season=2025&pair=progression&group=attackers&minutes=270&pin=p_12&league=La+Liga'));
  const base = comparePlayers(players, '58', custom);
  const expected = radarProfile(base.rows, players[58], false).map(a => a.percentile);
  for (const lang of siteLanguages) {
    const { metrics, axes } = topRightCopy[lang];
    const chart = comparePlayers(players, '58', custom, { metrics, locale: languageTag[lang] });
    assert.deepEqual(chart.rows, base.rows);
    assert.equal(chart.x.title, metrics.carries + ' / 90');
    assert.equal(chart.y.title, metrics.passes + ' / 90');
    assert.equal(chart.fmt(0.6), lang === 'en' ? '0.60' : '0,60');
    assert.equal(chart.tick(0.25), lang === 'en' ? '0.25' : '0,25');
    const profile = radarProfile(chart.rows, players[58], false, metrics);
    assert.deepEqual(profile.map(a => a.percentile), expected);
    for (const axis of profile) {
      assert.equal(axis.label, metrics[axis.metric]);
      assert.ok(axes[axis.metric]);
    }
    const {canonical} = siteAlternates('/top-right-lamine', lang);
    const link = new URL(shareUrl(canonical, viewQuery(custom)));
    assert.equal(link.pathname, (lang === 'en' ? '' : '/' + lang) + '/top-right-lamine');
    assert.equal(link.searchParams.get('utm_source'), 'statcard');
    assert.equal(link.searchParams.get('utm_medium'), 'share');
    assert.deepEqual(readView(link.searchParams), custom);
  }
});
