import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/league-duels-supplement-105.json' with { type: 'json' };
import fixtures from './backfills/recoveries-fotmob.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const { reports } = evidence;
const count = x => Number.isSafeInteger(x) && x >= 0;
const ids = rows => rows.map(row => row.id);
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

test('each FotMob league split belongs to the right Barcelona appearance and player URL', () => {
  assert.equal(evidence.provider, 'FotMob');
  assert.equal(evidence.player_id, 1467236);
  const games = fixtures.filter(r => r.date <= evidence.through && r.competition === 'La Liga' && r.team === 'Barcelona');
  assert.equal(games.length, 116);
  assert.deepEqual(ids(reports), ids(games).sort((a, b) => a - b));
  assert.equal(new Set(reports.map(r => r.url)).size, reports.length);
  const sheets = [...historic, ...autumn];
  for (const row of reports) {
    assert.match(row.url, /^https:\/\/www\.fotmob\.com\/match\/[1-9]\d*\?player=1467236$/);
    for (const source of [games, possession, sheets]) {
      const fixture = source.find(r => r.id === row.id);
      assert.equal(fixture.team, 'Barcelona');
      assert.equal(fixture.competition, 'La Liga');
      for (const field of ['date', 'opponent', 'score']) assert.equal(row[field], fixture[field]);
      if (source !== sheets) assert.equal(row.url, fixture.url);
    }
  }
});

test('published duels reconcile inside each FotMob report, without filling absent counts', () => {
  for (const row of reports) {
    const { aerial_won, aerial_total, ground_won, ground_total, duel_won, duel_lost } = row;
    assert.ok(count(aerial_won) && count(aerial_total) && aerial_won <= aerial_total);
    if (ground_total === null) {
      assert.equal(ground_won, null);
      continue;
    }
    assert.ok(count(ground_won) && count(ground_total) && ground_won <= ground_total);
    const wins = aerial_won + ground_won;
    if (duel_won !== null) assert.equal(duel_won, wins);
    if (duel_lost !== null) assert.equal(duel_lost, aerial_total + ground_total - wins);
  }
  assert.deepEqual(ids(reports.filter(r => r.duel_won === null)), [128, 295]);
  assert.deepEqual(ids(reports.filter(r => r.duel_lost === null)), [144, 145, 153, 156, 295]);
});

test('all 116 have explicit aerial fractions, but Sevilla in March has no ground split', () => {
  const played = reports.filter(r => r.aerial_total > 0);
  assert.deepEqual(ids(played), [
    128, 132, 137, 139, 141, 147, 157, 160, 164, 165, 166, 169, 193, 237, 250, 257, 265, 270, 271, 283, 322,
  ]);
  assert.deepEqual(ids(played.filter(r => r.aerial_won > 0)), [141, 147, 237]);
  assert.deepEqual([sum(played, 'aerial_won'), sum(played, 'aerial_total')], [3, 24]);
  assert.equal(reports.filter(r => r.aerial_total === 0 && r.aerial_won === 0).length, 95);
  assert.deepEqual(ids(reports.filter(r => r.ground_total === null)), [295]);
  const sevilla = reports.find(r => r.id === 295);
  assert.deepEqual([sevilla.opponent, sevilla.date, sevilla.aerial_total], ['Sevilla', '2026-03-15', 0]);
  const ground = reports.filter(r => r.ground_total !== null);
  assert.deepEqual([ground.length, sum(ground, 'ground_won'), sum(ground, 'ground_total')], [115, 772, 1421]);
});
