import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/domestic-dribbles-107.json' with { type: 'json' };
import recoveries from './backfills/recoveries-fotmob.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };
import passing from './backfills/fotmob-passing-context.json' with { type: 'json' };
import breaks from './backfills/fotmob-line-breaks.json' with { type: 'json' };
import club from './backfills/club-duels.json' with { type: 'json' };
import progression from './backfills/progression-evidence-98.json' with { type: 'json' };
import league from './backfills/league-ground-duels.json' with { type: 'json' };
import cups from './backfills/domestic-cup-duels.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const { reports } = evidence;
const ids = rows => rows.map(row => row.id);

test('domestic dribbles cover only games missing an indexed fraction', () => {
  const prior = [...club.reports, ...club.quotedGroundDuels, ...progression.reports];
  const known = new Set(ids(prior.filter(row => Number.isSafeInteger(row.dribbles_attempted))));
  const domestic = recoveries.filter(row => row.date <= evidence.through && row.team === 'Barcelona'
    && ['La Liga', 'Copa del Rey', 'Supercopa de Espana'].includes(row.competition));
  assert.equal(domestic.length, 133);
  assert.deepEqual(ids(reports), ids(domestic.filter(row => !known.has(row.id))).sort((a, b) => a - b));
  assert.equal(new Set(reports.map(row => row.url)).size, 23);
  assert.equal(new Set(reports.map(row => row.gameId)).size, 23);
});

test('FotMob and 365Scores player reports match the reviewed fixtures, touches and minutes', () => {
  assert.deepEqual([evidence.player, evidence.team, evidence.fotmobPlayerId, evidence.athleteId, evidence.memberId],
    ['Lamine Yamal', 'Barcelona', 1467236, 131182, 67787784]);
  const sheets = [...historic, ...autumn];
  const passes = [...passing.reports, ...breaks.reports];
  const lineups = [...league.reports, ...league.missing, ...cups.reports];
  for (const row of reports) {
    for (const archive of [recoveries, possession, sheets]) {
      const fixture = archive.find(m => m.id === row.id);
      assert.equal(fixture.team, evidence.team);
      for (const key of ['date', 'opponent', 'score', 'competition']) assert.equal(row[key], fixture[key]);
      if (archive !== sheets) assert.equal(row.url, fixture.url);
    }
    assert.match(row.url, /^https:\/\/www\.fotmob\.com\/match\/[1-9]\d*\?player=1467236$/);
    assert.equal(row.touches, possession.find(m => m.id === row.id).touches);
    const minutes = passes.find(m => m.id === row.id);
    assert.equal(row.url, minutes.url);
    assert.equal(row.minutes, minutes.minutes_played);
    const game = lineups.find(m => m.id === row.id);
    for (const key of ['date', 'opponent', 'score', 'gameId']) assert.equal(row[key], game[key]);
    assert.equal(game.url, 'https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=UTC&userCountryId=1&gameId=' + row.gameId);
  }
});

test('16 explicit pairs agree; omissions and the Cádiz discrepancy remain distinct', () => {
  const measured = reports.filter(r => r.dribbles_attempted !== null);
  assert.deepEqual(ids(reports.filter(r => r.dribbles_attempted === null)), [129, 135, 137, 144, 152, 295, 330]);
  for (const row of reports) {
    const { dribbles_succeeded: made, dribbles_attempted: attempts, successfulDribbles } = row;
    if (attempts === null) {
      assert.deepEqual([made, successfulDribbles], [null, null]);
      continue;
    }
    assert.ok(Number.isSafeInteger(made) && Number.isSafeInteger(attempts) && made >= 0 && made <= attempts);
    const fraction = successfulDribbles.match(/^(\d+)\/(\d+) \(\d+%\)$/);
    assert.ok(fraction);
    assert.deepEqual(fraction.slice(1).map(Number), [made, attempts]);
  }
  const sum = key => measured.reduce((n, r) => n + r[key], 0);
  assert.deepEqual([measured.length, sum('dribbles_succeeded'), sum('dribbles_attempted')], [16, 67, 111]);
  assert.equal(reports.find(r => r.id === 159).successfulDribbles, '0/1 (0%)');
  const cadiz = club.reports.find(r => r.id === 130);
  assert.deepEqual([cadiz.dribbles_succeeded, cadiz.dribbles_attempted], [2, null]);
  assert.equal(reports.find(r => r.id === 130).successfulDribbles, '3/4 (75%)');
});

test('separate dated StatMuse results cover the eight missing league denominators', () => {
  const leagueRows = reports.filter(r => r.competition === 'La Liga');
  assert.deepEqual(ids(evidence.statmuse), ids(leagueRows));
  for (const row of evidence.statmuse) {
    const player = leagueRows.find(r => r.id === row.id);
    assert.equal(row.date, player.date);
    for (const metric of ['completed', 'attempted']) {
      assert.equal(row[metric], 'https://www.statmuse.com/fc/ask?l=laliga&q=Lamine+Yamal+dribbles+' + metric + '+on+' + row.date);
    }
    const pair = [row.dribbles_succeeded, row.dribbles_attempted];
    if (row.id === 130) {
      assert.deepEqual(pair, [3, 4]);
      assert.deepEqual(pair, [player.dribbles_succeeded, player.dribbles_attempted]);
    } else {
      assert.deepEqual(pair, [0, 0]);
      assert.equal(club.reports.find(r => r.id === row.id).dribbles_succeeded, 0);
      assert.equal(player.dribbles_attempted, null);
    }
  }
});
