import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/european-dribbles-108.json' with { type: 'json' };
import recovery from './backfills/recoveries-fotmob.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };
import passing from './backfills/fotmob-passing-context.json' with { type: 'json' };
import breaks from './backfills/fotmob-line-breaks.json' with { type: 'json' };
import duels from './backfills/european-duels.json' with { type: 'json' };
import uefa from './backfills/uefa-match-detail.json' with { type: 'json' };
import club from './backfills/club-duels.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const { reports, statmuse } = evidence;
const ids = rows => rows.map(row => row.id);
const pair = row => [row.dribbles_succeeded, row.dribbles_attempted];
const count = n => Number.isSafeInteger(n) && n >= 0;
const sum = (rows, key) => rows.reduce((n, row) => n + row[key], 0);

test('exactly one FotMob and 365Scores report per Champions League appearance', () => {
  assert.deepEqual([evidence.player, evidence.team, evidence.competition, evidence.fotmobPlayerId],
    ['Lamine Yamal', 'Barcelona', 'Champions Lg', 1467236]);
  assert.deepEqual([evidence.athleteId, evidence.memberId], [duels.athleteId, duels.memberId]);
  const sheets = [...historic, ...autumn].filter(r => r.date <= evidence.through && r.id !== null &&
    r.team === evidence.team && r.competition === evidence.competition);
  assert.deepEqual(ids(reports), ids(sheets).sort((a, b) => a - b));
  assert.equal(new Set(reports.map(r => r.url)).size, 37);
  assert.equal(new Set(reports.map(r => r.gameId)).size, 37);

  const minutes = [...passing.reports, ...breaks.reports];
  for (const row of reports) {
    for (const source of [sheets, recovery, possession, duels.reports]) {
      const fixture = source.find(m => m.id === row.id);
      for (const key of ['date', 'opponent', 'score']) assert.equal(fixture[key], row[key]);
      if (source === recovery || source === possession) assert.equal(fixture.url, row.url);
    }
    assert.match(row.url, /^https:\/\/www\.fotmob\.com\/match\/[1-9]\d*\?player=1467236$/);
    assert.equal(row.touches, possession.find(m => m.id === row.id).touches);
    const player = minutes.find(m => m.id === row.id);
    assert.equal(row.url, player.url);
    assert.equal(row.minutes, player.minutes_played);
    const lineup = duels.reports.find(m => m.id === row.id);
    assert.equal(row.gameId, lineup.gameId);
    assert.equal(lineup.url, 'https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=UTC&userCountryId=1&gameId=' + row.gameId);
  }
});

test('36 explicit dribble pairs agree across the two lineup sources; one remains omitted', () => {
  const measured = reports.filter(row => row.dribbles_attempted !== null);
  assert.deepEqual(ids(reports.filter(row => row.dribbles_attempted === null)), [294]);
  for (const row of measured) {
    const [made, attempts] = pair(row);
    assert.ok(count(made) && count(attempts) && made <= attempts);
    const observed = row.successfulDribbles.match(/^(\d+)\/(\d+) \(\d+%\)$/);
    assert.ok(observed);
    assert.deepEqual(observed.slice(1).map(Number), [made, attempts]);
  }
  assert.deepEqual([measured.length, sum(measured, 'dribbles_succeeded'), sum(measured, 'dribbles_attempted')], [36, 141, 246]);
  assert.ok(reports.every(row => count(row.possessionLost)));
  assert.equal(sum(reports, 'possessionLost'), 624);
  const identical = measured.filter(row => {
    const { successful, attempted } = uefa.find(m => m.id === row.id).dribbles;
    return successful === row.dribbles_succeeded && attempted === row.dribbles_attempted;
  });
  assert.deepEqual(ids(identical), [151, 177, 242]);
});

test('Dortmund, Inter and Newcastle retain distinct published counts and missing values', () => {
  assert.deepEqual(ids(statmuse), [242, 248, 294]);
  const game = id => reports.find(row => row.id === id);
  for (const row of statmuse) {
    assert.equal(row.date, game(row.id).date);
    for (const metric of ['attempted', 'completed']) {
      assert.equal(row[metric], 'https://www.statmuse.com/fc/ask?l=ucl&q=Lamine+Yamal+dribbles+' + metric + '+on+' + row.date);
    }
  }
  assert.deepEqual(statmuse.map(pair), [[3, 7], [14, 20], [0, 0]]);
  assert.deepEqual(pair(club.quotedGroundDuels.find(row => row.id === 242)), pair(statmuse[0]));
  assert.deepEqual(pair(game(242)), [2, 5]);
  assert.deepEqual(pair(game(248)), [14, 20]);
  assert.deepEqual(uefa.find(row => row.id === 248).dribbles, { successful: 17, attempted: 25 });
  assert.deepEqual(pair(game(294)), [null, null]);
  assert.equal(game(294).successfulDribbles, null);
  assert.deepEqual(uefa.find(row => row.id === 294).dribbles, { successful: 3, attempted: 6 });
});
